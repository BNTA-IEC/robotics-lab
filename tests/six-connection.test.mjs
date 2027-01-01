import test from 'node:test';
import assert from 'node:assert/strict';
import {deploymentMode} from '../six-axis-agent/deployment.mjs';
import {askAgent,RELAY} from '../six-axis-agent/agent.mjs';
import {initializeConnection} from '../six-axis-agent/connection.mjs';

const check={question:'connection_check',language:'en',history:[],scene:{objects:[]},retryTransport:false};
test('only IEC Pages connects automatically',()=>{
  assert.equal(deploymentMode('https://bnta-iec.github.io'),'hosted');
  for (const origin of ['https://fork.github.io','http://127.0.0.1:4226','https://bnta-iec.github.io.example.com','http://bnta-iec.github.io','null',undefined])
    assert.equal(deploymentMode(origin),'local');
});
test('hosted checks use the owned relay, no student credentials and no real desk data',async()=>{
  let requests=0;
  const result=await askAgent({hosted:true},check,undefined,async(url,options)=>{
    requests++;
    assert.equal(url,RELAY);
    assert.equal(url,'https://bnta-robot-lab-connection.zhinii.chatgpt.site/api/chat');
    assert.deepEqual(options.headers,{'Content-Type':'application/json'});
    const body=JSON.parse(options.body);
    assert.equal(body.messages.length,2);
    assert.deepEqual(JSON.parse(body.messages[1].content).scene,{objects:[]});
    assert.equal(body.scene_image,undefined);
    assert.equal(body.model,undefined);
    return Response.json({choices:[{message:{content:JSON.stringify({reply:'Ready.',actions:[]})}}]});
  });
  assert.equal(requests,1);
  assert.deepEqual(result.actions,[]);
});
test('a failed hosted check does not silently succeed or repeat the request',async()=>{
  const failures=[
    ()=>Response.json({error:'provider'},{status:503}),
    ()=>Response.json({error:'origin'},{status:403}),
    ()=>Response.json({configured:true}),
    ()=>{throw new TypeError('offline');}
  ];
  for(const fail of failures){
    let requests=0;
    await assert.rejects(initializeConnection(signal=>askAgent({hosted:true},check,signal,async()=>{
      requests++;return fail();
    }),{attempts:1}));
    assert.equal(requests,1);
  }
});
test('an unresponsive check is aborted',async()=>{
  let captured;
  await assert.rejects(initializeConnection(signal=>{
    captured=signal;return new Promise(()=>{});
  },{attempts:1,timeoutMs:10}),/connectionTimeout/);
  assert.ok(captured.aborted);
});
