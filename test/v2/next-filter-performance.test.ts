// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {recordNextFilterTiming} from '../../src/ui/next/next-filter-performance';

it('keeps at most twenty anonymous local measurements and distinguishes frame delay from synchronous work',()=>{
  const callbacks:FrameRequestCallback[]=[],root=document.createElement('main');document.body.append(root);
  const frame=vi.spyOn(window,'requestAnimationFrame').mockImplementation(callback=>{callbacks.push(callback);return callbacks.length;});
  const warn=vi.spyOn(console,'warn').mockImplementation(()=>{});
  window.__talespireFilterTimings=[];
  try{
    const started=performance.now()-1100;
    for(let i=0;i<25;i++)recordNextFilterTiming(root,started,{scope:'spells',captureMs:1,renderMs:3,restoreMs:1,totalMs:5});
    expect(window.__talespireFilterTimings).toHaveLength(20);expect(warn).not.toHaveBeenCalled();
    callbacks.at(-1)!(0);
    expect(window.__talespireFilterTimings.at(-1)!.frameDelayMs).toBeGreaterThanOrEqual(1000);
    expect(warn).toHaveBeenCalledWith('CHARSHEET_FILTER_FRAME_DELAY',expect.any(String));
    expect(Object.keys(window.__talespireFilterTimings[0]!)).toEqual(['scope','captureMs','renderMs','restoreMs','totalMs','frameDelayMs']);
  }finally{frame.mockRestore();warn.mockRestore();root.remove();delete window.__talespireFilterTimings;}
});
