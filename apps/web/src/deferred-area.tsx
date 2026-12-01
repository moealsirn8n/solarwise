import React,{Suspense} from 'react';
type Props={label:string;children:React.ReactNode};
/** Scope-keyed boundary: loading or chunk failures never replace the navigation shell. */
export class DeferredArea extends React.Component<Props,{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){if(this.state.failed)return <section className="panel sw-section-load" role="alert"><h2>Unable to open {this.props.label}</h2><p>The page could not load. Navigate to another section or reload after saving any open work.</p><button type="button" className="secondary" onClick={()=>{if(window.dispatchEvent(new Event('solarwise:leave-designer',{cancelable:true}))&&window.confirm('Reload SolarWise? Unsaved changes may be lost.'))window.location.reload();}}>Reload workspace</button></section>;
 return <Suspense fallback={<section className="panel sw-section-load" role="status" aria-live="polite"><span className="sw-load-icon" aria-hidden="true"/> <span>Loading {this.props.label}…</span></section>}>{this.props.children}</Suspense>;}
}
