param([string]$ProjectPath = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $ProjectPath).Path
if (!(Test-Path -LiteralPath (Join-Path $root 'compose.yaml'))) { throw 'ProjectPath must be the existing SolarWise project folder.' }
Push-Location -LiteralPath $root
try {
    $files = @(Get-ChildItem -LiteralPath 'database/migrations' -Filter '*.sql' | Sort-Object Name)
    if ($files.Count -ne 23 -or $files[-1].BaseName -ne '023_safe_site_deletion') { throw 'Expected all 23 UI-07 migration files. Apply the source update first.' }
    $ledger = @(& docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -At -c 'SELECT version FROM solarwise.schema_migrations ORDER BY version;')
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read database migration history. Make sure the original Docker Compose database is running.' }
    $ledger = @($ledger | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    foreach ($f in $files[0..20]) { if ($ledger -notcontains $f.BaseName) { throw "Prerequisite migration missing: $($f.BaseName). Stop and check the database." } }
    foreach ($version in $ledger) { if ($files.BaseName -notcontains $version) { throw "Unknown migration: $version. Stop and inspect." } }
    if (($ledger -contains '023_safe_site_deletion') -and ($ledger -notcontains '022_site_map_links')) { throw 'Invalid ledger: 023 without 022.' }
    if ($ledger -contains '023_safe_site_deletion') { Write-Host 'All 23 migrations already applied. No database changes required.'; return }
    $tag = (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8)
    $backup = "backups/ui07-database-$tag"
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    $remote = "/tmp/solarwise-before-ui07-$tag.dump"
    $local = "$backup/solarwise-before-ui07.dump"
    & docker compose exec -T postgres pg_dump -U postgres -d solarwise -Fc -f $remote
    if ($LASTEXITCODE -ne 0) { throw 'Database backup failed. No migration was applied.' }
    & docker compose cp "postgres:$remote" $local
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $local) -or (Get-Item -LiteralPath $local).Length -le 0) { throw 'Database backup copy failed. No migration was applied.' }
    & docker compose exec -T postgres pg_restore --list $remote | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Backup archive validation failed. No migration was applied.' }
    Get-FileHash -Algorithm SHA256 -LiteralPath $local | Out-File -Encoding utf8 "$backup/checksum.txt"
    Write-Host "Database backup saved at $local"
    foreach ($f in @($files[21..22])) {
        if ($ledger -contains $f.BaseName) { continue }
        & docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f "/solarwise-db/migrations/$($f.Name)"
        if ($LASTEXITCODE -ne 0) { throw "Migration $($f.BaseName) failed. Stop; keep the backup and do not restart the API." }
    }
    $final = @(& docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -At -c 'SELECT version FROM solarwise.schema_migrations ORDER BY version;')
    if ($LASTEXITCODE -ne 0) { throw 'Could not verify final migration history.' }
    foreach ($f in $files) { if ($final -notcontains $f.BaseName) { throw "Migration not verified: $($f.BaseName)" } }
    & docker compose exec -T postgres rm -f $remote
    Write-Host 'UI-07 database migration complete. All 23 migrations verified. Run npm test and npm run build before restarting.'
} finally { Pop-Location }
