import test from 'node:test'
import assert from 'node:assert/strict'
import {daylight} from '../scripts/daylight.ts'

test('daylight follows the opposing windows and bounces into the interior',()=>{
  const data=daylight()
  assert.equal(data.length,128*22*84*4)
  // 높이 1.2 m에서 RGB는 천공광의 방향, A는 표면에서 되비친 빛이다.
  function light(x:number,z:number){
    const p=Math.floor((x+.5)*8)+128*(11+22*Math.floor((z+.5)*8))
    return {southwest:data[p*4+2]-128,bounce:data[p*4+3]}
  }
  const near=light(8.3,8),far=light(8.3,5.1)
  assert.ok(near.southwest>far.southwest&&far.southwest>0)
  assert.ok(near.bounce>far.bounce&&far.bounce>0)
  assert.ok(light(8.3,.95).southwest<0)
  assert.ok(light(3.1,3.2).bounce<far.bounce)
})
