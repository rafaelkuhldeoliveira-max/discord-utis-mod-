import { expect, test } from "bun:test";
import { missionsFrom } from "../src/core/ui/settings/pages/Orbs/missionModel";
const config = {messages:{questName:"Vídeo"}, rewards_config:{rewards:[{type:4,orb_quantity:100}]}, task_config:{tasks:{WATCH_VIDEO:{target:120}}}, expires_at:"2030-01-01T00:00:00Z"};
test("observed progress and rewards; no invented progress",()=>{
 const raw = [{id:"1",config,user_status:{enrolled_at:"2026-01-01",progress:{WATCH_VIDEO:{value:30}}}}];
 const before=JSON.stringify(raw);const q=missionsFrom(raw,0)[0];
 expect(q.state).toBe("active");expect(q.reward).toBe("100 Orbs");expect(q.tasks[0]).toContain("25%");expect(q.tasks[0]).toContain("1min 30s");expect(JSON.stringify(raw)).toBe(before);
});
test("absent progress is unknown; expired and claimed states",()=>{
 const q=missionsFrom(new Map([["1",{id:"1",config}]]),Date.parse("2031-01-01"))[0];
 expect(q.state).toBe("expired");expect(q.tasks[0]).toContain("não informado");
 expect(missionsFrom([{id:"1",config,userStatus:{claimedAt:"x"}}],0)[0].state).toBe("claimed");
 expect(missionsFrom(null)).toEqual([]);
});

import { watchQuests } from "../src/core/ui/settings/pages/Orbs/questWatcher";
test("malformed quest does not hide valid quests",()=>{
 const broken={id:"broken",get config(){throw Error("bad quest");}};
 expect(missionsFrom([broken,{id:"good",config}],0).map(x=>x.id)).toEqual(["good"]);
});
test("store unavailable or throwing is harmless; dispose idempotently",()=>{
 let calls=0; const stop=watchQuests(()=>{throw Error("not ready");},()=>{calls++;},60000);
 expect(calls).toBe(1);stop();stop();expect(calls).toBe(1);
});
test("unsubscribe and ignore callbacks after unmount",()=>{
 let cb:()=>void=()=>{};let removed=0;let calls=0;
 const store={addChangeListener(fn:()=>void){cb=fn;},removeChangeListener(fn:()=>void){expect(fn).toBe(cb);removed++;}};
 const stop=watchQuests(()=>store,()=>{calls++;},60000);
 cb();expect(calls).toBe(2);stop();stop();cb();expect(calls).toBe(2);expect(removed).toBe(1);
});
test("throwing subscription and removal do not break the panel",()=>{
 let calls=0;
 const stop=watchQuests(()=>({addChangeListener(){throw Error("bad listener");},removeChangeListener(){throw Error("bad cleanup");}}),()=>{calls++;},60000);
 expect(calls).toBe(1);expect(stop).not.toThrow();
});
