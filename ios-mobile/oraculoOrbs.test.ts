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
