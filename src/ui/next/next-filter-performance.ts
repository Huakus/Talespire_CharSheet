export interface NextFilterTiming {
  scope:string;
  captureMs:number;
  renderMs:number;
  restoreMs:number;
  totalMs:number;
  frameDelayMs:number|null;
}
declare global { interface Window { __talespireFilterTimings?:NextFilterTiming[]; } }

/** Bounded, local diagnostics only. No character data, persistence calls or telemetry. */
export function recordNextFilterTiming(root:HTMLElement,started:number,timing:Omit<NextFilterTiming,'frameDelayMs'>):void {
  const view=root.ownerDocument.defaultView;
  if(!view)return;
  const entry:NextFilterTiming={...timing,frameDelayMs:null};
  const history=view.__talespireFilterTimings??=[];
  history.push(entry);if(history.length>20)history.splice(0,history.length-20);
  if(entry.totalMs>=250)console.warn('CHARSHEET_SLOW_FILTER',JSON.stringify(entry));
  view.requestAnimationFrame?.(()=>{
    entry.frameDelayMs=performance.now()-started;
    if(root.isConnected&&entry.totalMs<250&&entry.frameDelayMs>=1000)console.warn('CHARSHEET_FILTER_FRAME_DELAY',JSON.stringify(entry));
  });
}
