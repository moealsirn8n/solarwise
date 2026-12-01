// Keep the latest active specification (or the newest archived fallback if no
// active one exists). All unarchived revisions are protected in a multi-row family.
// Reference checks are separate and mandatory in the controller.
type Revision={id:string;revision_no:number;archived_at:unknown};
export function eligibleArchivedRevision(r:Revision, family:readonly Revision[]):boolean{
 const ordered=[...family].sort((a,b)=>b.revision_no-a.revision_no);
 const retained=ordered.find(v=>!v.archived_at)??ordered[0];
 return !!r.archived_at&&r.id!==retained?.id&&ordered.some(v=>v.id===r.id);
}
export function eligibleIndividualRevision(r:Revision,family:readonly Revision[]):boolean{
 return (family.length===1&&family[0].id===r.id)||eligibleArchivedRevision(r,family);
}
