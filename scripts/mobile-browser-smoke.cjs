// Local fixture-only responsive smoke test. Never uses real accounts or production data.
const {createServer}=require('node:http');
const {createRequire}=require('node:module');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:4173';
const track={Id:1,StageId:1,Code:'grade-1',Kind:'Grade',NameAr:'الصف الأول',NameEn:'Grade one',DescriptionAr:'تدريب',DescriptionEn:'Practice'};
const topic={Id:1,NameAr:'الأعداد والعمليات الحسابية',NameEn:'Numbers and arithmetic operations',DescriptionAr:'تدريب الأعداد',DescriptionEn:'Number practice',Icon:'',IsFree:true,ProblemsCount:20};
const practice={TrackId:1,CategoryId:1,Total:2,Page:1,PageSize:5,Items:[{Id:1,CategoryId:1,TitleAr:'جمع الأعداد',TitleEn:'Addition',Points:10,IsSolved:false},{Id:2,CategoryId:1,TitleAr:'طرح الأعداد',TitleEn:'Subtraction',Points:10,IsSolved:false}]};
const lockedTopic={...topic,Id:2,NameAr:'الهندسة',NameEn:'Geometry',IsFree:false};
const lockedTopic2={...topic,Id:3,NameAr:'الإحصاء',NameEn:'Statistics',IsFree:false};
function token(role,tier='Premium'){return ['eyJhbGciOiJub25lIn0',Buffer.from(JSON.stringify({role,tier,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'fixture'].join('.')}
function roleOf(req){try{return JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url')).role}catch{return 'Student'}}
const customizations=new Map();
function fixture(req){
 const path=new URL(req.url,'http://localhost').pathname.replace(/^\/api/,'');
 const role=roleOf(req);
 let tier='Premium';try{tier=JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url')).tier||'Premium'}catch{}
 const free=tier==='Free';
 const user={Id:1,FullName:'Responsive Fixture Student',Email:'responsive-fixture@example.invalid',Role:role,SubscriptionType:tier,CurrentStageId:1};
 const solvedFixture=id=>({Id:id,PracticeScopeId:1,Title:'Fixture internal title '+id,QuestionText:'Fixture question '+id,StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',Points:10,ViewsCount:0,IsSolved:true,HasAttempted:true,WasCorrect:true,SelectedOptionId:id*10,CorrectOptionId:id*10,IsFavorite:false,AttemptCount:1,FirstAttemptCorrect:true,CanRetry:false,MasteryStatus:'Mastered',IsInErrorNotebook:false,IsErrorNotebookArchived:false,DetailedSolution:'$1+1=2$',Options:[{Id:id*10,LatexCode:'2',Order:1},{Id:id*10+1,LatexCode:'3',Order:2}]});
 const routes={
  '/users/profile':user,
  '/users/leaderboard':{StageId:1,NameAr:'الابتدائية',NameEn:'Primary',Period:'all',Page:1,PageSize:20,TotalLearners:2,StageParticipants:2,MyRank:1,Entries:[{Rank:1,DisplayName:'Fixture Default',AvatarKey:null,SolvedProblems:6,Points:60,FirstTryCorrect:5,IsCurrentUser:true},{Rank:2,DisplayName:'Fixture Pi',AvatarKey:'pi',SolvedProblems:1,Points:10,FirstTryCorrect:1,IsCurrentUser:false}]},
  '/users/customization':customizations.get(req.headers.authorization)||{DisplayName:null,AvatarKey:null},
  '/platform/brand':{Revision:1,WebsiteUrl:'https://example.invalid/',Profile:{NameAr:'MathSuper',NameEn:'MathSuper',SupportEmail:'support@example.invalid',Phone:'+31 20 000 0000',ContactAddressAr:'عنوان اختباري',ContactAddressEn:'Fixture address',SocialLinks:[]}},
  '/users/onboarding':{NextStep:'Complete'},
  '/users/subscription':{IsPremium:!free,SubscriptionType:tier},
  '/users/learning-stage':{StageId:1,NameAr:'الابتدائية',NameEn:'Primary'},
  '/users/learning-track':{Enabled:true,StageId:1,TrackId:1,Track:track},
  '/stages/1/tracks':{Enabled:true,Items:[{...track,ProblemsCount:20,CategoriesCount:1,SkillsCount:1,FreeProblemsCount:20}]},
  '/learning-tracks/1':{Track:track,Categories:free?[topic,lockedTopic,lockedTopic2]:[topic],Skills:[],Examples:[]},
  '/users/learning-tracks/1/progress':{TrackId:1,StageId:1,TrackPracticeIsolationEnabled:true,ProblemsCount:20,Solved:0,CompletionPercent:0,Categories:[{CategoryId:1,ProblemsCount:20,IsLocked:false,Solved:0,Attempted:0,Mastered:0},...(free?[{CategoryId:2,ProblemsCount:20,IsLocked:true,Solved:0,Attempted:0,Mastered:0},{CategoryId:3,ProblemsCount:20,IsLocked:true,Solved:0,Attempted:0,Mastered:0}]:[])]},
  '/users/learning-tracks/1/categories/1/problems':(()=>{const params=new URL(req.url,'http://localhost').searchParams;const q=(params.get('q')||'').toLowerCase();const items=practice.Items.filter(p=>!q||p.TitleAr.includes(q)||p.TitleEn.toLowerCase().includes(q)).map(p=>({...p,StageId:1,StageNameAr:'الابتدائية',StageNameEn:'Primary',CategoryNameAr:topic.NameAr,CategoryNameEn:topic.NameEn,HasAttempted:false,IsFavorite:false}));return {...practice,Total:items.length,Items:items};})(),
  '/users/favorites':[], '/users/solved':[], '/users/error-notebook':[],
  '/users/learning-tracks/continue':{TrackId:1,Problem:null},
  '/problems/1':solvedFixture(1),
  '/problems/2':solvedFixture(2),
  '/users/learning-tracks/1/categories/1/next':new URL(req.url,'http://localhost').searchParams.get('afterProblemId')==='1'?{TrackId:1,CategoryId:1,HasNext:true,Problem:{Id:2,CategoryId:1,TitleAr:'طرح',TitleEn:'Subtraction',RequiresRetry:false}}:{TrackId:1,CategoryId:1,HasNext:false},

  '/users/dashboard':{...user,SolvedProblemsCount:0,FavoriteProblemsCount:0,TotalPoints:0,SuccessRate:0,RecentSolved:[],RecentFavorites:[],RecentActivities:[]},
  '/users/journey':{StageId:1,TrackId:1,StageNameAr:'الابتدائية',StageNameEn:'Primary',Categories:[],SolvedProblems:0,TotalProblems:20,TotalPoints:0,AttemptedProblems:0,CompletionPercent:0,LearningSessionsEnabled:false},
  '/stages/1/free-categories':{StageId:1,FreeCategoryIds:[1],Categories:[]},
  '/users/custom-exams/availability':{Enabled:true},
  '/users/custom-exams/setup':{Track:track,Categories:[{...topic,Count:20,DifficultyCounts:[{Level:1,Count:20}]}],Counts:[5,10,15,20],PassPercent:70},
  '/users/custom-exams':{Items:[],Total:0,PageSize:10,HasUnfinished:false},
  '/users/certificates':{IssuanceEnabled:false,Items:[]},
  '/admin/engagement/overview':{TotalStudents:0,NewStudents:0,ActiveSolvers:0,OnlineLearners:0,DailyActivity:[],Stages:[]},
  '/stages':[], '/categories':[],
 };
 return Object.prototype.hasOwnProperty.call(routes,path)?routes[path]:undefined;
}
if(process.argv.includes('--api')){
 createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','*');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, OPTIONS');
  res.setHeader('Content-Type','application/json');
  res.setHeader('Access-Control-Expose-Headers','X-Total-Count,X-Due-Count');
  res.setHeader('X-Total-Count','0');
  res.setHeader('X-Due-Count','0');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  if(req.method==='POST'&&new URL(req.url,'http://localhost').pathname==='/api/auth/forgot-password'){
   let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{
    let email;try{email=JSON.parse(body).Email}catch{}
    if(email==='not-registered@example.invalid'){res.writeHead(404);res.end(JSON.stringify({Success:false,Errors:{Email:['RecoveryEmailNotRegistered']}}));}
    else{res.writeHead(202);res.end(JSON.stringify({Success:true,Data:{Accepted:true}}));}
   });return;
  }
  if(req.method==='PUT'&&new URL(req.url,'http://localhost').pathname==='/api/users/customization'){
   let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{try{const data=JSON.parse(body);if(!['circle','pi',null].includes(data.AvatarKey)||typeof data.DisplayName!=='string')throw Error('invalid fixture');customizations.set(req.headers.authorization,data);res.writeHead(200);res.end(JSON.stringify({Success:true,Data:data}));}catch{res.writeHead(400);res.end(JSON.stringify({Message:'Invalid fixture customization'}));}});return;
  }
  if(req.method!=='GET'){res.writeHead(405);return res.end(JSON.stringify({Message:'Fixture is read-only'}))}
  const data=fixture(req);
  res.writeHead(data===undefined?503:200);
  res.end(JSON.stringify(data===undefined?{Message:'Fixture endpoint not implemented'}:{Success:true,Data:data}));
 }).listen(4174,'127.0.0.1');
}else{
 const load=createRequire(process.env.PLAYWRIGHT_HOME+'/package.json');
 const {chromium}=load('playwright');
 const fs=require('node:fs');
 const errors=[];
 async function run(){
  const browser=await chromium.launch({headless:true});
  fs.mkdirSync('mobile-browser-results',{recursive:true});
  try{
   for(const [locale,width,scheme] of [['ar',320,'light'],['ar',390,'dark'],['ar',430,'light'],['en',320,'dark'],['en',390,'light'],['en',430,'dark']]){
    for(const role of ['public','Student','Admin']){
     const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
     // Block all external network requests; fixtures only.
     await context.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
     if(role!=='public')await context.addCookies([{name:'token',value:token(role),url:base}]);
     const page=await context.newPage();
     const pageErrors=[];
     page.on('pageerror',error=>{pageErrors.push(error.message);console.error('BROWSER_PAGE_ERROR',page.url(),error.stack||error.message);});
     page.on('console',message=>{if(message.type()==='error'&&/hydration|Hydration|server rendered|Minified React error #418/.test(message.text()))console.error('HYDRATION_CONSOLE',page.url(),message.text());});
     const paths=role==='public'?['/','/login','/register','/stages','/contact','/premium','/about','/forgot-password']:role==='Student'?['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings']:['/admin','/admin/users','/admin/categories','/admin/problems','/admin/learning-tracks','/admin/editorial','/admin/analytics','/admin/activity','/admin/settings'];
     for(const path of paths){
      const tag=[locale,width,scheme,role,path.replaceAll('/','_')].join('-');
      try{
       pageErrors.length=0;
       let solvedItems=[],restartRequests=[];
       if(path==='/dashboard/solved'){
        solvedItems=[101,102].map(Id=>({Id,Title:locale==='ar'?'حل المعادلة $2x+7=19(base+'/'+locale+(path==='/'?'':path),{waitUntil:'domcontentloaded',timeout:25000});
       assert(response&&response.ok(),'HTTP '+response?.status());
       await page.waitForTimeout(650);
       assert(!page.url().includes('/login')||path==='/login','Unexpected authentication redirect');
       if(path==='/dashboard/categories/1/1')await page.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).last().waitFor({timeout:10000});
       if(path==='/dashboard/exams')await page.getByRole('button',{name:locale==='ar'?'إنشاء امتحان':'New exam',exact:true}).waitFor({timeout:10000});
       const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
       assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
       assert.equal(pageErrors.length,0,pageErrors.join('; '));
       if(path==='/forgot-password'){
        const email=page.locator('input[type=email]');
        await email.fill('not-registered@example.invalid');
        const submit=page.getByRole('button',{name:locale==='ar'?'طلب رابط الاستعادة':'Request recovery link',exact:true});
        assert(await submit.isEnabled(),'Local recovery fixture must be ready without external CAPTCHA');
        {
         await submit.click();
         await page.getByRole('alert').filter({hasText:locale==='ar'?'البريد الإلكتروني غير مستخدم في المنصة.':'This email is not registered on the platform.'}).waitFor({timeout:10000});
         assert.equal(await email.inputValue(),'not-registered@example.invalid');
         console.log('PASS recovery unknown email',locale,width,scheme);
        }
       }
       if(path==='/contact'){
        await page.locator('a[href="mailto:support@example.invalid"]').first().waitFor({timeout:10000});
        await page.locator('a[href="tel:+31200000000"]').first().waitFor({timeout:10000});
       }
       if(path==='/dashboard/solved'){
        const individual=page.getByRole('button',{name:locale==='ar'?'إعادة التدريب':'Restart practice',exact:true});
        const bulk=page.getByRole('button',{name:locale==='ar'?'إعادة تدريب جميع المحلولة':'Restart all solved',exact:true});
        await individual.first().waitFor({timeout:15000});
        assert.equal(await individual.count(),2);
        await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>!b.disabled&&/Restart practice|إعادة التدريب/.test(b.textContent||'')));
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await individual.first().click();
        const dialog=page.getByRole('dialog');
        await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).click();
        assert.equal(restartRequests.length,0,'Cancel must never submit a reset');
        await individual.first().click();
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===1,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(restartRequests.length,1);assert.equal(restartRequests[0].ProblemId,101);
        await bulk.click();
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        await bulk.waitFor({state:'hidden',timeout:15000});
        assert.equal(restartRequests.length,2);assert.equal(restartRequests[1].ProblemId,undefined);
        assert.equal(await individual.count(),0);
        console.log('PASS solved reset cancel, single and bulk',locale,width,scheme);
       }
       if(path==='/dashboard/leaderboard'){
        const defaultRow=page.locator('li').filter({hasText:'Fixture Default'}).last();
        const piRow=page.locator('li').filter({hasText:'Fixture Pi'}).last();
        await defaultRow.locator('[data-avatar-key="circle"]').waitFor({timeout:10000});
        await piRow.locator('[data-avatar-key="pi"]').waitFor({timeout:10000});
        assert.equal(await defaultRow.locator('[data-avatar-key]').count(),1);
        assert.equal(await piRow.locator('[data-avatar-key]').count(),1);
       }
       if(path==='/dashboard/settings'){
        const name=page.getByRole('textbox',{name:locale==='ar'?'الاسم المعروض':'Display name'});
        await name.waitFor({timeout:10000});
        const chosen='Math Hero '+locale+' '+width;
        await name.fill(chosen);
        await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).click();
        await page.getByRole('button',{name:locale==='ar'?'حفظ التعديلات':'Save changes',exact:true}).click();
        await page.getByRole('status').filter({hasText:locale==='ar'?'تم الحفظ.':'Saved.'}).waitFor({timeout:10000});
        await page.reload({waitUntil:'domcontentloaded'});
        await name.waitFor({timeout:10000});
        assert.equal(await name.inputValue(),chosen,'Display name must persist after reload');
        assert.equal(await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).getAttribute('aria-pressed'),'true');
       }
       if(path==='/dashboard/categories'){
        assert.equal(await page.getByText(locale==='ar'?'تغيير الصف أو المستوى':'Change grade or level',{exact:true}).count(),0,'Grade switching belongs in settings only');
        assert.equal(await page.getByText(locale==='ar'?'تغيير المرحلة':'Change stage',{exact:true}).count(),0,'Stage switching belongs in settings only');
        const card=page.getByRole('link',{name:locale==='ar'?topic.NameAr:topic.NameEn,exact:true});
        await card.waitFor({timeout:10000});
        await card.click();
        await page.waitForURL('**/dashboard/categories/1/1');
       }
       if(path==='/dashboard/exams'){
        await page.getByRole('button',{name:locale==='ar'?'امتحاناتي وشهاداتي':'My exams and certificates',exact:true}).click();
        await page.getByText(locale==='ar'?'لا توجد امتحانات سابقة.':'No previous exams.',{exact:true}).waitFor({timeout:10000});
       }
       if(path==='/dashboard/categories/1/1'){
        const search=page.getByRole('searchbox',{name:locale==='ar'?'البحث في مسائل الفئة':'Search topic problems'});
        await search.fill(locale==='ar'?'طرح':'Subtraction');
        await page.getByRole('link').filter({hasText:locale==='ar'?'طرح الأعداد':'Subtraction'}).waitFor({timeout:10000});
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>{const u=new URL(e.name);return u.pathname.endsWith('/categories/1/problems')&&u.searchParams.get('q')&&u.searchParams.get('pageSize')==='5'}),{},{timeout:10000});
        assert.equal(await page.getByRole('link').filter({hasText:locale==='ar'?'جمع الأعداد':'Addition'}).count(),0,'Search must remove nonmatching card');
        await search.fill('');
        const crumb=page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true});
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).waitFor({timeout:10000});
        assert.equal(await page.getByRole('link',{name:locale==='ar'?'العودة للفئات':'Back to topics',exact:true}).count(),0,'Duplicate category back action');
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).click();
        await page.waitForURL('**/dashboard/categories');
        const detailRequests=[];
        const recordRequest=req=>{const url=new URL(req.url());if(url.port==='4174')detailRequests.push(url.pathname);};
        page.on('request',recordRequest);
        await page.goto(base+'/'+locale+'/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
        const resultButton=page.getByRole('button',{name:locale==='ar'?'عرض الحل والنتيجة':'View result and solution',exact:true});
        await resultButton.waitFor({timeout:15000});
        const dialog=page.getByRole('dialog');
        const next=dialog.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true});
        await page.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true}).waitFor({timeout:15000});
        assert.equal(await dialog.count(),0,'Historical solved result must not open automatically');
        await resultButton.click();
        await dialog.waitFor({timeout:10000});
        await next.waitFor({timeout:15000});
        assert.equal(await page.getByText('Fixture internal title 1',{exact:true}).count(),0,'Duplicate question title visible');
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname==='/api/problems/2'),{},{timeout:15000});
        assert.equal(detailRequests.filter(p=>p==='/api/problems/2').length,1,'Next problem prefetched once before click');
        assert.equal(detailRequests.filter(p=>p==='/api/users/favorite/check/1').length,0,'No duplicate favorite lookup');
        const transitionStart=Date.now();
        await next.click();
        await page.waitForURL('**/dashboard/problems/2?trackId=1&categoryId=1');
        await page.getByText('Fixture question 2',{exact:true}).waitFor({timeout:15000});
        console.log('LOCAL next problem render ms',Date.now()-transitionStart,locale,width,scheme);
        page.off('request',recordRequest);
        await resultButton.click();
        await dialog.getByText(locale==='ar'?'لا توجد مسائل أخرى غير محلولة ومتاحة في هذه الفئة.':'No other available unsolved problems in this topic.',{exact:true}).waitFor({timeout:15000});
        assert.equal(await next.count(),0,'Next link should not exist at end of category');
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        await page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true}).getByRole('link',{name:'Numbers',exact:true}).click();
        await page.waitForURL('**/dashboard/categories/1/1');
        assert.equal(pageErrors.length,0,pageErrors.join('; '));
        console.log('PASS continuation',locale,width,scheme);
       }
       // Keep positive evidence for the changed screens, not just failures.
       if(width===390&&((role==='Student'&&['/dashboard','/dashboard/settings','/dashboard/exams','/dashboard/analytics','/dashboard/categories','/dashboard/leaderboard'].includes(path))||(role==='public'&&['/stages','/premium','/contact'].includes(path)))){
        await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
       }
       console.log('PASS',tag);
      }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true}).catch(()=>{});}
     }
     await context.close();
    }
   }
   for(const [locale,width,scheme] of [['ar',390,'dark'],['en',1440,'light']]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Free'),url:base}]);
     const page=await context.newPage();
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     const locks=page.locator('[data-category-locked="true"]');
     await locks.first().waitFor({timeout:15000});
     assert.equal(await locks.count(),2,'Only restricted categories have overlays');
     assert.equal(await page.getByRole('link',{name:locale==='ar'?lockedTopic.NameAr:lockedTopic.NameEn,exact:true}).count(),0,'Locked card must not expose a practice link');
     if(width>=1280){
      const columns=await locks.first().evaluate(el=>getComputedStyle(el.closest('article').parentElement).gridTemplateColumns.split(' ').length);
      assert.equal(columns,3,'Wide category grid must have three columns');
     }
     await locks.first().getByRole('button').click();
     await page.getByRole('dialog').waitFor({timeout:10000});
     console.log('PASS locked category overlay',locale,width,scheme);
    }catch(e){errors.push('locked category '+locale+': '+e.message);}
    finally{await context.close();}
   }
  }finally{await browser.close();fs.writeFileSync('mobile-browser-results/report.json',JSON.stringify({errors},null,2))}
  assert.equal(errors.length,0,errors.join('\n'));
 }
 run().catch(error=>{console.error(error);process.exitCode=1});
}
:'Solve $2x+7=19(base+'/'+locale+(path==='/'?'':path),{waitUntil:'domcontentloaded',timeout:25000});
       assert(response&&response.ok(),'HTTP '+response?.status());
       await page.waitForTimeout(650);
       assert(!page.url().includes('/login')||path==='/login','Unexpected authentication redirect');
       if(path==='/dashboard/categories/1/1')await page.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).last().waitFor({timeout:10000});
       if(path==='/dashboard/exams')await page.getByRole('button',{name:locale==='ar'?'إنشاء امتحان':'New exam',exact:true}).waitFor({timeout:10000});
       const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
       assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
       assert.equal(pageErrors.length,0,pageErrors.join('; '));
       if(path==='/forgot-password'){
        const email=page.locator('input[type=email]');
        await email.fill('not-registered@example.invalid');
        const submit=page.getByRole('button',{name:locale==='ar'?'طلب رابط الاستعادة':'Request recovery link',exact:true});
        assert(await submit.isEnabled(),'Local recovery fixture must be ready without external CAPTCHA');
        {
         await submit.click();
         await page.getByRole('alert').filter({hasText:locale==='ar'?'البريد الإلكتروني غير مستخدم في المنصة.':'This email is not registered on the platform.'}).waitFor({timeout:10000});
         assert.equal(await email.inputValue(),'not-registered@example.invalid');
         console.log('PASS recovery unknown email',locale,width,scheme);
        }
       }
       if(path==='/contact'){
        await page.locator('a[href="mailto:support@example.invalid"]').first().waitFor({timeout:10000});
        await page.locator('a[href="tel:+31200000000"]').first().waitFor({timeout:10000});
       }
       if(path==='/dashboard/leaderboard'){
        const defaultRow=page.locator('li').filter({hasText:'Fixture Default'}).last();
        const piRow=page.locator('li').filter({hasText:'Fixture Pi'}).last();
        await defaultRow.locator('[data-avatar-key="circle"]').waitFor({timeout:10000});
        await piRow.locator('[data-avatar-key="pi"]').waitFor({timeout:10000});
        assert.equal(await defaultRow.locator('[data-avatar-key]').count(),1);
        assert.equal(await piRow.locator('[data-avatar-key]').count(),1);
       }
       if(path==='/dashboard/settings'){
        const name=page.getByRole('textbox',{name:locale==='ar'?'الاسم المعروض':'Display name'});
        await name.waitFor({timeout:10000});
        const chosen='Math Hero '+locale+' '+width;
        await name.fill(chosen);
        await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).click();
        await page.getByRole('button',{name:locale==='ar'?'حفظ التعديلات':'Save changes',exact:true}).click();
        await page.getByRole('status').filter({hasText:locale==='ar'?'تم الحفظ.':'Saved.'}).waitFor({timeout:10000});
        await page.reload({waitUntil:'domcontentloaded'});
        await name.waitFor({timeout:10000});
        assert.equal(await name.inputValue(),chosen,'Display name must persist after reload');
        assert.equal(await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).getAttribute('aria-pressed'),'true');
       }
       if(path==='/dashboard/categories'){
        assert.equal(await page.getByText(locale==='ar'?'تغيير الصف أو المستوى':'Change grade or level',{exact:true}).count(),0,'Grade switching belongs in settings only');
        assert.equal(await page.getByText(locale==='ar'?'تغيير المرحلة':'Change stage',{exact:true}).count(),0,'Stage switching belongs in settings only');
        const card=page.getByRole('link',{name:locale==='ar'?topic.NameAr:topic.NameEn,exact:true});
        await card.waitFor({timeout:10000});
        await card.click();
        await page.waitForURL('**/dashboard/categories/1/1');
       }
       if(path==='/dashboard/exams'){
        await page.getByRole('button',{name:locale==='ar'?'امتحاناتي وشهاداتي':'My exams and certificates',exact:true}).click();
        await page.getByText(locale==='ar'?'لا توجد امتحانات سابقة.':'No previous exams.',{exact:true}).waitFor({timeout:10000});
       }
       if(path==='/dashboard/categories/1/1'){
        const search=page.getByRole('searchbox',{name:locale==='ar'?'البحث في مسائل الفئة':'Search topic problems'});
        await search.fill(locale==='ar'?'طرح':'Subtraction');
        await page.getByRole('link').filter({hasText:locale==='ar'?'طرح الأعداد':'Subtraction'}).waitFor({timeout:10000});
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>{const u=new URL(e.name);return u.pathname.endsWith('/categories/1/problems')&&u.searchParams.get('q')&&u.searchParams.get('pageSize')==='5'}),{},{timeout:10000});
        assert.equal(await page.getByRole('link').filter({hasText:locale==='ar'?'جمع الأعداد':'Addition'}).count(),0,'Search must remove nonmatching card');
        await search.fill('');
        const crumb=page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true});
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).waitFor({timeout:10000});
        assert.equal(await page.getByRole('link',{name:locale==='ar'?'العودة للفئات':'Back to topics',exact:true}).count(),0,'Duplicate category back action');
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).click();
        await page.waitForURL('**/dashboard/categories');
        const detailRequests=[];
        const recordRequest=req=>{const url=new URL(req.url());if(url.port==='4174')detailRequests.push(url.pathname);};
        page.on('request',recordRequest);
        await page.goto(base+'/'+locale+'/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
        const resultButton=page.getByRole('button',{name:locale==='ar'?'عرض الحل والنتيجة':'View result and solution',exact:true});
        await resultButton.waitFor({timeout:15000});
        const dialog=page.getByRole('dialog');
        const next=dialog.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true});
        await page.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true}).waitFor({timeout:15000});
        assert.equal(await dialog.count(),0,'Historical solved result must not open automatically');
        await resultButton.click();
        await dialog.waitFor({timeout:10000});
        await next.waitFor({timeout:15000});
        assert.equal(await page.getByText('Fixture internal title 1',{exact:true}).count(),0,'Duplicate question title visible');
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname==='/api/problems/2'),{},{timeout:15000});
        assert.equal(detailRequests.filter(p=>p==='/api/problems/2').length,1,'Next problem prefetched once before click');
        assert.equal(detailRequests.filter(p=>p==='/api/users/favorite/check/1').length,0,'No duplicate favorite lookup');
        const transitionStart=Date.now();
        await next.click();
        await page.waitForURL('**/dashboard/problems/2?trackId=1&categoryId=1');
        await page.getByText('Fixture question 2',{exact:true}).waitFor({timeout:15000});
        console.log('LOCAL next problem render ms',Date.now()-transitionStart,locale,width,scheme);
        page.off('request',recordRequest);
        await resultButton.click();
        await dialog.getByText(locale==='ar'?'لا توجد مسائل أخرى غير محلولة ومتاحة في هذه الفئة.':'No other available unsolved problems in this topic.',{exact:true}).waitFor({timeout:15000});
        assert.equal(await next.count(),0,'Next link should not exist at end of category');
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        await page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true}).getByRole('link',{name:'Numbers',exact:true}).click();
        await page.waitForURL('**/dashboard/categories/1/1');
        assert.equal(pageErrors.length,0,pageErrors.join('; '));
        console.log('PASS continuation',locale,width,scheme);
       }
       // Keep positive evidence for the changed screens, not just failures.
       if(width===390&&((role==='Student'&&['/dashboard','/dashboard/settings','/dashboard/exams','/dashboard/analytics','/dashboard/categories','/dashboard/leaderboard'].includes(path))||(role==='public'&&['/stages','/premium','/contact'].includes(path)))){
        await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
       }
       console.log('PASS',tag);
      }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true}).catch(()=>{});}
     }
     await context.close();
    }
   }
   for(const [locale,width,scheme] of [['ar',390,'dark'],['en',1440,'light']]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Free'),url:base}]);
     const page=await context.newPage();
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     const locks=page.locator('[data-category-locked="true"]');
     await locks.first().waitFor({timeout:15000});
     assert.equal(await locks.count(),2,'Only restricted categories have overlays');
     assert.equal(await page.getByRole('link',{name:locale==='ar'?lockedTopic.NameAr:lockedTopic.NameEn,exact:true}).count(),0,'Locked card must not expose a practice link');
     if(width>=1280){
      const columns=await locks.first().evaluate(el=>getComputedStyle(el.closest('article').parentElement).gridTemplateColumns.split(' ').length);
      assert.equal(columns,3,'Wide category grid must have three columns');
     }
     await locks.first().getByRole('button').click();
     await page.getByRole('dialog').waitFor({timeout:10000});
     console.log('PASS locked category overlay',locale,width,scheme);
    }catch(e){errors.push('locked category '+locale+': '+e.message);}
    finally{await context.close();}
   }
  }finally{await browser.close();fs.writeFileSync('mobile-browser-results/report.json',JSON.stringify({errors},null,2))}
  assert.equal(errors.length,0,errors.join('\n'));
 }
 run().catch(error=>{console.error(error);process.exitCode=1});
}
,StageId:1,StageName:locale==='ar'?'الابتدائية':'Primary',CategoryId:1,CategoryName:locale==='ar'?'الأعداد':'Numbers',Points:10,IsSolved:true,HasAttempted:true}));
        await page.route(url=>url.pathname==='/api/users/solved'||url.pathname==='/api/users/practice/reset-solved',async route=>{
         const req=route.request(),pathname=new URL(req.url()).pathname;
         const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'X-Total-Count','x-total-count':String(solvedItems.length)};
         if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
         if(pathname==='/api/users/solved'&&req.method()==='GET')return route.fulfill({status:200,headers,json:{Success:true,Data:solvedItems}});
         if(pathname==='/api/users/practice/reset-solved'&&req.method()==='POST'){
          const body=req.postDataJSON();restartRequests.push(body);
          if(body.StageId!==1||body.TrackId!==1||body.SolvedOnly!==true)return route.fulfill({status:400,headers,json:{Message:'Incorrect fixture scope'}});
          const previous=solvedItems.length;
          solvedItems=body.ProblemId==null?[]:solvedItems.filter(p=>p.Id!==body.ProblemId);
          const count=previous-solvedItems.length;
          return route.fulfill({status:200,headers,json:{Success:true,Data:{StageId:1,TrackId:1,CategoryId:null,ProblemId:body.ProblemId??null,SolvedOnly:true,ResetProblems:count,ResetSolved:count,PreservedFavorites:0,PracticeCycleReset:true}}});
         }
         return route.fulfill({status:405,headers});
        });
       }
       const response=await page.goto(base+'/'+locale+(path==='/'?'':path),{waitUntil:'domcontentloaded',timeout:25000});
       assert(response&&response.ok(),'HTTP '+response?.status());
       await page.waitForTimeout(650);
       assert(!page.url().includes('/login')||path==='/login','Unexpected authentication redirect');
       if(path==='/dashboard/categories/1/1')await page.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).last().waitFor({timeout:10000});
       if(path==='/dashboard/exams')await page.getByRole('button',{name:locale==='ar'?'إنشاء امتحان':'New exam',exact:true}).waitFor({timeout:10000});
       const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
       assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
       assert.equal(pageErrors.length,0,pageErrors.join('; '));
       if(path==='/forgot-password'){
        const email=page.locator('input[type=email]');
        await email.fill('not-registered@example.invalid');
        const submit=page.getByRole('button',{name:locale==='ar'?'طلب رابط الاستعادة':'Request recovery link',exact:true});
        assert(await submit.isEnabled(),'Local recovery fixture must be ready without external CAPTCHA');
        {
         await submit.click();
         await page.getByRole('alert').filter({hasText:locale==='ar'?'البريد الإلكتروني غير مستخدم في المنصة.':'This email is not registered on the platform.'}).waitFor({timeout:10000});
         assert.equal(await email.inputValue(),'not-registered@example.invalid');
         console.log('PASS recovery unknown email',locale,width,scheme);
        }
       }
       if(path==='/contact'){
        await page.locator('a[href="mailto:support@example.invalid"]').first().waitFor({timeout:10000});
        await page.locator('a[href="tel:+31200000000"]').first().waitFor({timeout:10000});
       }
       if(path==='/dashboard/leaderboard'){
        const defaultRow=page.locator('li').filter({hasText:'Fixture Default'}).last();
        const piRow=page.locator('li').filter({hasText:'Fixture Pi'}).last();
        await defaultRow.locator('[data-avatar-key="circle"]').waitFor({timeout:10000});
        await piRow.locator('[data-avatar-key="pi"]').waitFor({timeout:10000});
        assert.equal(await defaultRow.locator('[data-avatar-key]').count(),1);
        assert.equal(await piRow.locator('[data-avatar-key]').count(),1);
       }
       if(path==='/dashboard/settings'){
        const name=page.getByRole('textbox',{name:locale==='ar'?'الاسم المعروض':'Display name'});
        await name.waitFor({timeout:10000});
        const chosen='Math Hero '+locale+' '+width;
        await name.fill(chosen);
        await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).click();
        await page.getByRole('button',{name:locale==='ar'?'حفظ التعديلات':'Save changes',exact:true}).click();
        await page.getByRole('status').filter({hasText:locale==='ar'?'تم الحفظ.':'Saved.'}).waitFor({timeout:10000});
        await page.reload({waitUntil:'domcontentloaded'});
        await name.waitFor({timeout:10000});
        assert.equal(await name.inputValue(),chosen,'Display name must persist after reload');
        assert.equal(await page.getByRole('button',{name:locale==='ar'?'باي':'pi',exact:true}).getAttribute('aria-pressed'),'true');
       }
       if(path==='/dashboard/categories'){
        assert.equal(await page.getByText(locale==='ar'?'تغيير الصف أو المستوى':'Change grade or level',{exact:true}).count(),0,'Grade switching belongs in settings only');
        assert.equal(await page.getByText(locale==='ar'?'تغيير المرحلة':'Change stage',{exact:true}).count(),0,'Stage switching belongs in settings only');
        const card=page.getByRole('link',{name:locale==='ar'?topic.NameAr:topic.NameEn,exact:true});
        await card.waitFor({timeout:10000});
        await card.click();
        await page.waitForURL('**/dashboard/categories/1/1');
       }
       if(path==='/dashboard/exams'){
        await page.getByRole('button',{name:locale==='ar'?'امتحاناتي وشهاداتي':'My exams and certificates',exact:true}).click();
        await page.getByText(locale==='ar'?'لا توجد امتحانات سابقة.':'No previous exams.',{exact:true}).waitFor({timeout:10000});
       }
       if(path==='/dashboard/categories/1/1'){
        const search=page.getByRole('searchbox',{name:locale==='ar'?'البحث في مسائل الفئة':'Search topic problems'});
        await search.fill(locale==='ar'?'طرح':'Subtraction');
        await page.getByRole('link').filter({hasText:locale==='ar'?'طرح الأعداد':'Subtraction'}).waitFor({timeout:10000});
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>{const u=new URL(e.name);return u.pathname.endsWith('/categories/1/problems')&&u.searchParams.get('q')&&u.searchParams.get('pageSize')==='5'}),{},{timeout:10000});
        assert.equal(await page.getByRole('link').filter({hasText:locale==='ar'?'جمع الأعداد':'Addition'}).count(),0,'Search must remove nonmatching card');
        await search.fill('');
        const crumb=page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true});
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).waitFor({timeout:10000});
        assert.equal(await page.getByRole('link',{name:locale==='ar'?'العودة للفئات':'Back to topics',exact:true}).count(),0,'Duplicate category back action');
        await crumb.getByRole('link',{name:locale==='ar'?'الفئات':'Topics',exact:true}).click();
        await page.waitForURL('**/dashboard/categories');
        const detailRequests=[];
        const recordRequest=req=>{const url=new URL(req.url());if(url.port==='4174')detailRequests.push(url.pathname);};
        page.on('request',recordRequest);
        await page.goto(base+'/'+locale+'/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
        const resultButton=page.getByRole('button',{name:locale==='ar'?'عرض الحل والنتيجة':'View result and solution',exact:true});
        await resultButton.waitFor({timeout:15000});
        const dialog=page.getByRole('dialog');
        const next=dialog.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true});
        await page.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true}).waitFor({timeout:15000});
        assert.equal(await dialog.count(),0,'Historical solved result must not open automatically');
        await resultButton.click();
        await dialog.waitFor({timeout:10000});
        await next.waitFor({timeout:15000});
        assert.equal(await page.getByText('Fixture internal title 1',{exact:true}).count(),0,'Duplicate question title visible');
        await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname==='/api/problems/2'),{},{timeout:15000});
        assert.equal(detailRequests.filter(p=>p==='/api/problems/2').length,1,'Next problem prefetched once before click');
        assert.equal(detailRequests.filter(p=>p==='/api/users/favorite/check/1').length,0,'No duplicate favorite lookup');
        const transitionStart=Date.now();
        await next.click();
        await page.waitForURL('**/dashboard/problems/2?trackId=1&categoryId=1');
        await page.getByText('Fixture question 2',{exact:true}).waitFor({timeout:15000});
        console.log('LOCAL next problem render ms',Date.now()-transitionStart,locale,width,scheme);
        page.off('request',recordRequest);
        await resultButton.click();
        await dialog.getByText(locale==='ar'?'لا توجد مسائل أخرى غير محلولة ومتاحة في هذه الفئة.':'No other available unsolved problems in this topic.',{exact:true}).waitFor({timeout:15000});
        assert.equal(await next.count(),0,'Next link should not exist at end of category');
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        await page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true}).getByRole('link',{name:'Numbers',exact:true}).click();
        await page.waitForURL('**/dashboard/categories/1/1');
        assert.equal(pageErrors.length,0,pageErrors.join('; '));
        console.log('PASS continuation',locale,width,scheme);
       }
       // Keep positive evidence for the changed screens, not just failures.
       if(width===390&&((role==='Student'&&['/dashboard','/dashboard/settings','/dashboard/exams','/dashboard/analytics','/dashboard/categories','/dashboard/leaderboard'].includes(path))||(role==='public'&&['/stages','/premium','/contact'].includes(path)))){
        await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
       }
       console.log('PASS',tag);
      }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true}).catch(()=>{});}
     }
     await context.close();
    }
   }
   for(const [locale,width,scheme] of [['ar',390,'dark'],['en',1440,'light']]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Free'),url:base}]);
     const page=await context.newPage();
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     const locks=page.locator('[data-category-locked="true"]');
     await locks.first().waitFor({timeout:15000});
     assert.equal(await locks.count(),2,'Only restricted categories have overlays');
     assert.equal(await page.getByRole('link',{name:locale==='ar'?lockedTopic.NameAr:lockedTopic.NameEn,exact:true}).count(),0,'Locked card must not expose a practice link');
     if(width>=1280){
      const columns=await locks.first().evaluate(el=>getComputedStyle(el.closest('article').parentElement).gridTemplateColumns.split(' ').length);
      assert.equal(columns,3,'Wide category grid must have three columns');
     }
     await locks.first().getByRole('button').click();
     await page.getByRole('dialog').waitFor({timeout:10000});
     console.log('PASS locked category overlay',locale,width,scheme);
    }catch(e){errors.push('locked category '+locale+': '+e.message);}
    finally{await context.close();}
   }
  }finally{await browser.close();fs.writeFileSync('mobile-browser-results/report.json',JSON.stringify({errors},null,2))}
  assert.equal(errors.length,0,errors.join('\n'));
 }
 run().catch(error=>{console.error(error);process.exitCode=1});
}
