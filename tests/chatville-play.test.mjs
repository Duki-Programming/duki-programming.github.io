import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const build=process.env.JEKYLL_DESTINATION || path.join(root,'dist');
const read=file=>readFileSync(file,'utf8');
const pages={ko:'/chatville/',en:'/chatville/en/',ja:'/chatville/ja/'};

test('every ChatVille page offers the browser preview and no longer says it is introduction only',()=>{
 assert.ok(existsSync(build),'Run bundle exec jekyll build --destination dist first.');
 const copy=JSON.parse(read(path.join(root,'_data/chatville_copy.yml')));
 for(const [lang,url] of Object.entries(pages)){
  const html=read(path.join(build,url,'index.html'));
  const actions=html.match(/<div class="cv-actions">[\s\S]*?<\/div>/)?.[0];
  assert.ok(actions,url);
  assert.equal((actions.match(/href="\/chatville\/game\/"/g)||[]).length,1,`${url}: one play link`);
  assert.ok(actions.includes(copy[lang].play),`${url}: play label`);
  assert.ok(actions.indexOf('/chatville/game/')<actions.indexOf('#village'),`${url}: play comes first`);
  assert.doesNotMatch(html,/data-effects-toggle|cv-effects|\/js\/chatville\.js|반짝임 켜짐/);
  assert.equal((html.match(/data-program-stats="chatville"/g)||[]).length,1,url);
  assert.deepEqual([...html.matchAll(/data-program-stat="(\w+)"/g)].map(m=>m[1]),['visitors','views','plays']);
  assert.ok(html.includes(copy[lang].plays_hint),url);
  for(const name of ['reading','photo-booth','jazzy-star']){
   assert.ok(html.includes('/assets/programs/chatville/'+name+'.png'),url);
   assert.ok(existsSync(path.join(root,'assets/programs/chatville',name+'.png')));
  }
  assert.match(html,/data-release-state="preview"/);
  assert.doesNotMatch(html,/소개만 공개|Introduction only|紹介のみ/);
  assert.doesNotMatch(html,/로컬 서버 설정|local server setup|ローカルサーバーの設定/);
 }
});

test('a published ChatVille game folder is complete and keeps secrets out',()=>{
 const game=path.join(root,'chatville/game');
 if(!existsSync(path.join(game,'index.html'))) return; // 게임 묶음을 아직 올리지 않은 상태
 const html=read(path.join(game,'index.html')), config=read(path.join(game,'config.js'));
 const versions=JSON.parse(read(path.join(game,'runtime-versions.json')));
 assert.match(html,/<script src="config\.js"><\/script>/);
 assert.match(html,/src="\.\.\/\.\.\/assets\/js\/chatville-plays\.js"/);
 assert.match(html,/window\.chatvilleInstance = instance;\s*window\.dispatchEvent\(new Event\("chatville-ready"\)\)/);
 assert.match(config,/window\.CHATVILLE_CONFIG\s*=\s*Object\.freeze\(/);
 const settings=JSON.parse(config.match(/Object\.freeze\((\{[^\n]*\})\);/)?.[1] ?? 'null');
 assert.ok(settings,'config.js holds one settings object');
 assert.deepEqual(Object.keys(settings).sort(),['api_origin','auto_connect']);
 assert.ok(settings.api_origin===''||/^https:\/\/[a-z0-9.-]+$/.test(settings.api_origin),'api_origin is empty or a bare https origin');
 assert.equal(typeof settings.auto_connect,'boolean');
 assert.doesNotMatch(config+html,/sk-[A-Za-z0-9_-]{20,}|OPENAI_API_KEY|Bearer\s+[A-Za-z0-9._-]{20,}/);
 const names=[...html.matchAll(/buildUrl \+ "\/([^"]+)"/g)].map(match=>match[1]);
 assert.ok(names.length>=4,'loader, framework, data and code files');
 for(const name of names){
  const file=path.join(game,'Build',name);
  assert.ok(existsSync(file),name);
  assert.ok(statSync(file).size<100*1024*1024,`${name}: under the GitHub file limit`);
 }
 assert.ok(Array.isArray(versions)&&versions.length>=1&&versions.length<=2,'latest and previous build only');
 for(const name of versions[0].files) assert.ok(existsSync(path.join(game,name)),name);
 assert.ok(existsSync(path.join(game,'.nojekyll')));
});
