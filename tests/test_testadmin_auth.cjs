const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = fs.readFileSync('player-pass-testadmin.html', 'utf8');
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'TESTADMIN module script exists');
const start = script.indexOf('// Fail closed immediately;');
const end = script.indexOf("login.addEventListener('submit'", start);
assert.ok(start >= 0 && end > start, 'auth guard and refresh code found');
const authCode = script.slice(start, end);
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; }
function setup() {
  const ids = ['login','logout','issue','devices','authstatus','result','devicelist'];
  const nodes = Object.fromEntries(ids.map(id => [id,{hidden:false,textContent:'',replaceChildren(){this.textContent='';}}]));
  const handlers = {};
  const state = {user: null, role: null, pendingUser: null, pendingRole: null};
  const db = {
    auth: {
      async getUser() { return state.pendingUser ? state.pendingUser.promise : {data:{user:state.user},error:null}; },
      onAuthStateChange(fn) { handlers.auth = fn; return {data:{subscription:{unsubscribe(){}}}}; }
    },
    async rpc() { return state.pendingRole ? state.pendingRole.promise : {data:state.role,error:null}; }
  };
  const context = {db,login:nodes.login,logout:nodes.logout,issue:nodes.issue,authstatus:nodes.authstatus,result:nodes.result,
    $:id=>nodes[id],queueMicrotask};
  vm.createContext(context);
  vm.runInContext(authCode + '\nthis.testApi={refresh,concealOperatorControls};',context);
  return {nodes,state,handlers,...context.testApi};
}
(async()=>{
  // An authorized TESTADMIN may see controls.
  {const t=setup();t.state.user={id:'admin'};t.state.role={iscored_handle:'TESTADMIN',is_admin:true};
   await t.refresh();assert.equal(t.nodes.issue.hidden,false);assert.equal(t.nodes.devices.hidden,false);}
  // A non-admin role cannot see controls.
  {const t=setup();t.state.user={id:'player'};t.state.role={iscored_handle:'TESTPLAYER',is_admin:false};
   await t.refresh();assert.equal(t.nodes.issue.hidden,true);}
  // Sign-out must hide immediately and invalidate pending role verification.
  {const t=setup();t.state.user={id:'admin'};t.state.pendingRole=deferred();
   const inFlight=t.refresh();await tick();t.handlers.auth();assert.equal(t.nodes.issue.hidden,true);
   t.state.user=null;t.state.pendingRole.resolve({data:{iscored_handle:'TESTADMIN',is_admin:true},error:null});
   await inFlight;await tick();assert.equal(t.nodes.issue.hidden,true);}
  // Identity switching during role lookup cannot grant stale access.
  {const t=setup();t.state.user={id:'admin'};t.state.role={iscored_handle:'TESTADMIN',is_admin:true};
   const userResponses=[{data:{user:{id:'admin'}},error:null},{data:{user:{id:'other'}},error:null}];
   t.state.pendingUser={get promise(){return Promise.resolve(userResponses.shift())}};
   await t.refresh();assert.equal(t.nodes.issue.hidden,true);}
  console.log('TESTADMIN auth regression: 4 scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1});
