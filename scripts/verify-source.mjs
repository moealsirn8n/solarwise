// Syntax and duplicate JSX attributes. This is not a substitute for full tsc or Vite build.
import {createRequire} from 'node:module';
import {readdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../',import.meta.url));
let ts;try{ts=require('typescript');}catch{console.error('Install the existing workspace dependencies to run source validation.');process.exit(1);}
let count=0,errors=0;
function visitFile(path){const src=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true,path.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);count++;
 function problem(pos,message){const location=src.getLineAndCharacterOfPosition(pos);console.error(`${relative(root,path)}:${location.line+1}:${location.character+1}: ${message}`);errors++;}
 for(const d of src.parseDiagnostics)problem(d.start??0,ts.flattenDiagnosticMessageText(d.messageText,' '));
 function walk(n){if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){const names=new Set();for(const a of n.attributes.properties){if(!ts.isJsxAttribute(a))continue;const name=a.name.getText(src);if(names.has(name))problem(a.getStart(src),'Duplicate JSX attribute: '+name);names.add(name);}}ts.forEachChild(n,walk);}walk(src);
}
function visit(dir){for(const f of readdirSync(dir,{withFileTypes:true})){const path=join(dir,f.name);if(f.isDirectory())visit(path);else if(f.isFile()&&/\.tsx?$/.test(f.name))visitFile(path);}}
for(const dir of ['apps/api/src','apps/web/src'])visit(join(root,dir));
visitFile(join(root,'apps/web/vite.config.ts'));
console.log(`Checked ${count} TypeScript sources; ${errors} syntax/duplicate JSX issue(s).`);if(errors)process.exitCode=1;
