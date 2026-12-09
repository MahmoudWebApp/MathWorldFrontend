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
const publicStages=[
 {Id:1,Order:1,NameAr:'المرحلة الابتدائية',NameEn:'Primary school',DescriptionAr:'الأعداد والعمليات الحسابية الأساسية',DescriptionEn:'Numbers and basic arithmetic'},
 {Id:2,Order:2,NameAr:'المرحلة الإعدادية',NameEn:'Middle school',DescriptionAr:'الجبر والهندسة والمهارات الرياضية',DescriptionEn:'Algebra, geometry and mathematical skills'},
 {Id:3,Order:3,NameAr:'المرحلة الثانوية',NameEn:'High school',DescriptionAr:'الدوال والمثلثات والتحليل الرياضي',DescriptionEn:'Functions, trigonometry and analysis'},
 {Id:4,Order:4,NameAr:'المرحلة الجامعية',NameEn:'University',DescriptionAr:'التفاضل والتكامل والجبر الخطي',DescriptionEn:'Calculus and linear algebra'}
];
function token(role,tier='Premium'){return ['eyJhbGciOiJub25lIn0',Buffer.from(JSON.stringify({role,tier,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'fixture'].join('.')}
function roleOf(req){try{return JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url')).role}catch{return 'Student'}}
const customizations=new Map();
function fixture(req){
 const path=new URL(req.url,'http://localhost').pathname.replace(/^\/api/,'');
 const role=roleOf(req);
 if(role==='Admin'&&/^\/admin\/mobile\/releases\/(android|ios)$/.test(path)){
  const android=path.endsWith('/android');
  return {Revision:1,Policy:{Enabled:true,LatestVersion:android?'1.4.2':'1.4.3',LatestBuild:android?42:43,MinimumBuild:0,StoreUrl:android?'https://play.google.com/store/apps/details?id=example.invalid':'https://apps.apple.com/app/id123456789',StoreConfirmed:true,NotesAr:'إصدار اختبار محلي',NotesEn:'Local fixture release',Maintenance:false,MaintenanceAr:'',MaintenanceEn:''},History:[]};
 }
 let tier='Premium';try{tier=JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url')).tier||'Premium'}catch{}
 const free=tier==='Free';
 const user={Id:1,FullName:'Responsive Fixture Student',Email:'responsive-fixture@example.invalid',Role:role,SubscriptionType:tier,CurrentStageId:1};
 const solvedFixture=id=>({Id:id,PracticeScopeId:1,Title:'Fixture internal title '+id,QuestionText:'Fixture question '+id,StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',Points:10,ViewsCount:0,IsSolved:true,HasAttempted:true,WasCorrect:true,SelectedOptionId:id*10,CorrectOptionId:id*10,IsFavorite:false,AttemptCount:1,FirstAttemptCorrect:true,CanRetry:false,MasteryStatus:'Mastered',IsInErrorNotebook:false,IsErrorNotebookArchived:false,DetailedSolution:'$1+1=2$',Options:[{Id:id*10,LatexCode:'2',Order:1},{Id:id*10+1,LatexCode:'3',Order:2}]});
 const stamp='2026-11-29T12:00:00Z';
 const codeBase={CreatedByAdminId:1,CreatedAtUtc:stamp,ExpiresAtUtc:'2026-12-29T12:00:00Z',RedeemedByUserId:null,RedeemedAtUtc:null,RevokedAtUtc:null,IsTestCode:false};
 const adminRoutes={
  '/admin/stages':publicStages,
  '/admin/analytics/overview':{GeneratedAtUtc:stamp,WindowDays:30,TotalStudents:12,ActiveStudentsInWindow:6,TotalProblems:20,TotalUniqueSolved:8,AttemptsInWindow:10,CorrectAttemptsInWindow:8,CorrectRatePercent:80,Stages:[],DailyActivity:[{DayUtc:stamp,Attempts:10,CorrectAttempts:8,UniqueStudents:6}],MostMissedCategories:[],MostMissedProblems:[]},
  '/admin/engagement/students':{Total:1,Page:1,PageSize:20,Students:[{Id:101,FullName:'Fixture monitored learner',CreatedAt:stamp,LastLoginAt:stamp,CurrentStageId:1,CurrentTrackId:1,IsActive:true,LastPracticeAt:stamp,LastExplicitSignOutAtUtc:null,LastHeartbeatAtUtc:stamp,IsOnline:true,Attempts:3}],Note:''},
  '/admin/learning-tracks':{Enabled:true,Items:[{Track:{...track,SortOrder:1,IsPublished:true,Revision:1},CategoryCount:1,SkillCount:1,ProblemCount:20}]},
  '/admin/learning-tracks/1':{Track:{...track,SortOrder:1,IsPublished:true,Revision:1},CategoryIds:[1],SkillIds:[],ProblemIds:[],FreeCategoryIds:[1],Coverage:{Categories:1,Skills:0,Problems:20,FreeProblems:20}},
  '/admin/categories':[{...topic,StageId:1}],
  '/editorial/problems/bank':{Total:1,Items:[{Id:101,StageId:1,CategoryId:1,TitleAr:'مسألة اختبارية',TitleEn:'Fixture editorial problem',HasOpenReview:false,OpenDraftId:null}]},
  '/admin/learners':{Total:2,Page:1,PageSize:10,TotalPages:1,Learners:[{Id:101,FullName:'Fixture Premium Learner',Email:'premium@example.invalid',CurrentStageId:1,StageNameAr:'الابتدائية',StageNameEn:'Primary',SubscriptionType:'Premium',PremiumExpiresAtUtc:'2027-11-29T12:00:00Z',IsActive:true,CreatedAt:stamp,SolvedProblems:6,AttemptedProblems:8,TotalAwardedPoints:60},{Id:102,FullName:'Fixture Free Learner',Email:'free@example.invalid',CurrentStageId:2,StageNameAr:'الإعدادية',StageNameEn:'Middle school',SubscriptionType:'Free',PremiumExpiresAtUtc:null,IsActive:false,CreatedAt:stamp,SolvedProblems:0,AttemptedProblems:0,TotalAwardedPoints:0}]},
  '/admin/premium-codes':{Total:3,Page:1,PageSize:20,Codes:[{...codeBase,Id:201,Label:'Fixture available code',PremiumDays:365,Status:'Available',CanDelete:false},{...codeBase,Id:202,Label:'Fixture expired code',PremiumDays:30,Status:'Expired',ExpiresAtUtc:'2026-11-29T13:00:00Z',CanDelete:true},{...codeBase,Id:203,Label:'Fixture redeemed code',PremiumDays:90,Status:'Redeemed',RedeemedByUserId:101,RedeemedAtUtc:stamp,CanDelete:false}]},
  '/admin/supervisors':{Total:2,Items:[{Id:301,FullName:'Fixture Content Supervisor',Email:'content@example.invalid',IsActive:true,StaffSetupPending:false,Permissions:3,Revision:1,CreatedAt:stamp},{Id:302,FullName:'Fixture Pending Supervisor',Email:'pending@example.invalid',IsActive:true,StaffSetupPending:true,Permissions:0,Revision:1,CreatedAt:stamp}]},
  '/editorial/problems':{Total:0,Items:[]}
 };
 const routes={
  ...(role==='Admin'?adminRoutes:{}),
  '/users/profile':user,
  '/users/leaderboard':{StageId:1,NameAr:'الابتدائية',NameEn:'Primary',Period:'all',Page:1,PageSize:20,TotalLearners:2,StageParticipants:2,MyRank:1,Entries:[{Rank:1,DisplayName:'Fixture Default',AvatarKey:null,SolvedProblems:6,Points:60,FirstTryCorrect:5,IsCurrentUser:true},{Rank:2,DisplayName:'Fixture Pi',AvatarKey:'pi',SolvedProblems:1,Points:10,FirstTryCorrect:1,IsCurrentUser:false}]},
  '/users/customization':customizations.get(req.headers.authorization)||{DisplayName:null,AvatarKey:null},
  '/platform/brand':{Revision:1,WebsiteUrl:'https://example.invalid/',Profile:{NameAr:'MathSuper',NameEn:'MathSuper',SupportEmail:'support@example.invalid',Phone:'+31 20 000 0000',ContactAddressAr:'عنوان اختباري',ContactAddressEn:'Fixture address',SocialLinks:[['YouTube','يوتيوب'],['TikTok','تيك توك'],['Facebook','فيسبوك'],['Instagram','إنستغرام']].map(([Platform,LabelAr],DisplayOrder)=>({Platform,LabelAr,LabelEn:Platform,Url:'https://example.invalid/'+Platform.toLowerCase(),IsEnabled:true,DisplayOrder}))}},
  '/users/onboarding':{NextStep:'Complete'},
  '/users/subscription':{IsPremium:!free,SubscriptionType:tier},
  '/users/achievements':{UniqueSolved:6,EarnedCount:1,TotalBadges:3,NextMilestone:10,Badges:[
    {Key:'fixture-first',TitleAr:'البداية',TitleEn:'First steps',DescriptionAr:'حل خمس مسائل',DescriptionEn:'Solve five problems',Icon:'medal',Unit:'problems',RequiredSolved:5,Earned:true,IsAvailable:true,CurrentProgress:6},
    {Key:'fixture-ten',TitleAr:'المثابرة',TitleEn:'Persistence',Icon:'target',RequiredSolved:10,Earned:false,IsAvailable:true,CurrentProgress:6},
    {Key:'fixture-premium',TitleAr:'التميّز',TitleEn:'Excellence',Icon:'crown',RequiredSolved:20,Earned:false,IsAvailable:!free,CurrentProgress:6}]},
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
  '/users/current-grade-report':{TrackId:1,StageId:1,Track:{Id:1,NameAr:track.NameAr,NameEn:track.NameEn},ProblemsCount:142,Solved:7,CompletionPercent:4.9,Attempts:11,AccuracyPercent:72.7,Points:70,Categories:[{CategoryId:1,NameAr:topic.NameAr,NameEn:topic.NameEn,ProblemsCount:138,Solved:7,Mastered:5,MasteryPercent:3.6,Attempts:10,AccuracyPercent:80,Correct:8,Points:70},{CategoryId:2,NameAr:'فئة بدون محاولات',NameEn:'Unattempted topic',ProblemsCount:2,Solved:0,Mastered:0,MasteryPercent:0,Attempts:0,Correct:0,Points:0},{CategoryId:3,NameAr:'فئة بدقة غير متاحة',NameEn:'Null accuracy topic',ProblemsCount:1,Solved:0,Mastered:0,MasteryPercent:0,Attempts:0,AccuracyPercent:null,Correct:0,Points:0},{CategoryId:4,NameAr:'فئة بدقة صفرية',NameEn:'Zero accuracy topic',ProblemsCount:1,Solved:0,Mastered:0,MasteryPercent:0,Attempts:1,AccuracyPercent:0,Correct:0,Points:0}],RecentAttempts:[{ProblemId:1,CategoryId:1,TitleAr:'احسب $2+2$',TitleEn:'Calculate $2+2$',IsCorrect:true,PointsEarned:10,SubmittedAtUtc:'2026-12-01T10:00:00Z',Source:'shared-practice'}],MetricsScope:'CurrentTrack',HistoryScope:'SharedPracticeAndRecordedTrackAttempts',ProgressScope:'SharedStagePracticeCycle',TrackPracticeIsolationEnabled:false},
  '/users/premium-analytics':{GeneratedAtUtc:'2026-11-30T12:00:00Z',AttemptedProblems:8,SolvedProblems:6,Attempts:10,CorrectAttempts:8,IncorrectAttempts:2,FirstTryCorrect:5,AwardedPoints:60,TimeSpentSeconds:300,TotalProblems:20,Categories:[{StageId:1,CategoryId:1,StageNameAr:'الابتدائية',StageNameEn:'Primary',CategoryNameAr:topic.NameAr,CategoryNameEn:topic.NameEn,AttemptedProblems:8,SolvedProblems:6,ErrorNotebookProblems:2,Attempts:10,CorrectAttempts:8,IncorrectAttempts:2,FirstTryCorrect:5,AwardedPoints:60,TimeSpentSeconds:300,TotalProblems:20,MasteredProblems:5}],RecentAttempts:[]},
  '/users/journey':{StageId:1,TrackId:1,StageNameAr:'الابتدائية',StageNameEn:'Primary',Categories:[],SolvedProblems:0,TotalProblems:20,TotalPoints:0,AttemptedProblems:0,CompletionPercent:0,LearningSessionsEnabled:false,CertificatesEnabled:true},
  '/stages/1/free-categories':{StageId:1,FreeCategoryIds:[1],Categories:[]},
  '/users/custom-exams/availability':{Enabled:true},
  '/users/daily-challenge':{DateUtc:'2026-12-01',StageId:1,TrackId:1,Total:5,Completed:2,Correct:1,Problems:Array.from({length:5},(_,i)=>({Id:201+i,CategoryId:1,TitleAr:'مسألة تدريب '+(i+1),TitleEn:'Challenge fixture '+(i+1),Points:10,IsAnswered:i<2,IsSolved:i===0}))},
  '/users/custom-exams/setup':{Track:track,Categories:[{...topic,Count:20,DifficultyCounts:[{Level:1,Count:20}]}],Counts:[5,10,15,20],PassPercent:70},
  '/users/custom-exams':{Items:[],Total:0,PageSize:10,HasUnfinished:false},
  '/users/certificates':{IssuanceEnabled:true,Total:1,Page:1,PageSize:5,Items:[{Id:'fixture-certificate',StageId:1,TrackId:1,CategoryId:1,Kind:'category',StudentName:'Fixture Student',TitleAr:'شهادة تدريب تجريبية',TitleEn:'Fixture training certificate',VerificationCode:'TEST-CERT-01',PolicyVersion:1,TotalProblems:20,RequiredSkills:2,IssuedAtUtc:'2026-11-30T12:00:00Z'}]},
  '/users/certificates/eligibility':{Kind:'grade',TitleAr:'الصف الحالي',TitleEn:'Current grade',TotalProblems:20,SolvedProblems:6,RequiredSkills:2,IndependentSkills:1,CatalogReady:true,Eligible:false},
  '/admin/engagement/overview':{GeneratedAtUtc:stamp,WindowDays:30,PresenceWindowMinutes:5,TotalStudents:12,NewStudents:4,ActiveSolvers:6,OnlineLearners:2,SuccessfulSolves:18,DailyActivity:[{DayUtc:'2026-11-29T00:00:00Z',ActiveSolvers:3,Signups:2},{DayUtc:'2026-11-30T00:00:00Z',ActiveSolvers:6,Signups:2}],Stages:[{StageId:1,NameAr:'الابتدائية',NameEn:'Primary',ActiveSolvers:6,OnlineLearners:2,SuccessfulSolves:18,Signups:4}]},
  '/stages':publicStages, '/categories':[],
  // Synthetic public numbers for local visual and data-binding verification only.
  '/stats':{TotalUsers:128,TotalProblems:1600,TotalCategories:88,TotalSkills:312,TotalSolved:0,TotalViews:0},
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
 const performanceSamples=[];

 // Capture the actual failing navigation, not a later attempt to reproduce it.
 // Public, local-fixture pages only. Never read or persist component props,
 // form values, storage, cookies, or DOM text.
 async function traceHydration(context,page,tag){
  const cdp=await context.newCDPSession(page);
  await cdp.send('Debugger.enable');
  let captured=0;
  cdp.on('Debugger.paused',async event=>{
   try{
    const description=String(event.data?.description||event.data?.value||'');
    // React may throw a private hydration sentinel (519), then report 418.
    // Also inspect the observed production throw frame when the sentinel is
    // an opaque object instead of an Error.
    if(!/hydration|React error #(418|519)\b/i.test(description)&&!event.callFrames.some(f=>f.functionName==='rD'&&f.url.includes('/_next/static/')))return;
    if(captured++>=8)return;
    const ancestry=[];
    for(const frame of event.callFrames.slice(0,5)){
     for(const scope of frame.scopeChain.filter(s=>s.type==='local')){
      if(!scope.object.objectId)continue;
      const props=await cdp.send('Runtime.getProperties',{objectId:scope.object.objectId,ownProperties:true});
      for(const entry of props.result.slice(0,35)){
       if(!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(entry.name)||entry.value?.type!=='object'||!entry.value.objectId)continue;
       const expression='(()=>{try{let f='+entry.name+';if(!f||typeof f.tag!=="number"||!("return" in f)||!("pendingProps" in f))return null;const p=[];for(let i=0;f&&i<14;i++,f=f.return){const t=f.elementType||f.type;const n=typeof t==="string"?t:(t&&(t.displayName||t.name))||null;p.push({tag:f.tag,name:typeof n==="string"?n:null,host:f.stateNode?.nodeName||null});}return p;}catch{return null;}})()';
       const v=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression,returnByValue:true,silent:true});
       if(Array.isArray(v.result.value))ancestry.push({frame:frame.functionName,nodes:v.result.value});
       if(ancestry.length>=3)break;
      }
      if(ancestry.length>=3)break;
     }
     if(ancestry.length>=3)break;
    }
    // Inspect only DOM node structure from the first throw frames. A host
    // mismatch needs the actual neighbouring server tags, not component props.
    const hostCandidates=[];
    for(const frame of event.callFrames.slice(0,2)){
     for(const scope of frame.scopeChain.filter(s=>s.type==='local'||s.type==='closure').slice(0,4)){
      if(!scope.object.objectId)continue;
      const props=await cdp.send('Runtime.getProperties',{objectId:scope.object.objectId,ownProperties:true});
      for(const entry of props.result.filter(p=>p.value?.subtype==='node').slice(0,6)){
       if(!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(entry.name))continue;
       const expression='(()=>{try{const n='+entry.name+';const shape=x=>x?{type:x.nodeType,name:x.nodeName}:null;return {node:shape(n),parent:shape(n.parentNode),previous:shape(n.previousSibling),next:shape(n.nextSibling)};}catch{return null;}})()';
       const v=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression,returnByValue:true,silent:true});
       if(v.result.value)hostCandidates.push({frame:frame.functionName,...v.result.value});
      }
     }
    }
    const record={tag,url:page.url(),ancestry,hostCandidates,frames:event.callFrames.slice(0,5).map(f=>({function:f.functionName,url:f.url,line:f.location.lineNumber,column:f.location.columnNumber}))};
    fs.appendFileSync('mobile-browser-results/hydration-live.jsonl',JSON.stringify(record)+'\n');
    console.error('HYDRATION_FIBER_TRACE',JSON.stringify(record));
   }catch(error){console.error('HYDRATION_TRACE_UNAVAILABLE',String(error.message||error));}
   finally{await cdp.send('Debugger.resume').catch(()=>{});}
  });
  await cdp.send('Debugger.setPauseOnExceptions',{state:'all'});
 }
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
     if(locale==='en'&&(role==='public'||(role==='Student'&&width===390&&scheme==='light')))await traceHydration(context,page,[locale,width,scheme,role].join('-'));
     page.on('pageerror',error=>{pageErrors.push(error.message);console.error('BROWSER_PAGE_ERROR',page.url(),error.stack||error.message);});
     page.on('console',message=>{if(message.type()==='error'&&/hydration|Hydration|server rendered|Minified React error #418/.test(message.text())){pageErrors.push(message.text());console.error('HYDRATION_CONSOLE',page.url(),message.text());}});
     const paths=role==='public'?['/','/login','/register','/stages','/contact','/premium','/about','/privacy','/forgot-password']:role==='Student'?['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/error-notebook','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings','/dashboard/upgrade','/premium']:['/admin','/admin/stages','/admin/users','/admin/supervisors','/admin/premium-codes','/admin/categories','/admin/problems','/admin/learning-tracks','/admin/editorial','/admin/analytics','/admin/engagement/students','/admin/activity','/admin/settings','/admin/notifications'];
     for(const path of paths){
      const tag=[locale,width,scheme,role,path.replaceAll('/','_')].join('-');
      try{
       pageErrors.length=0;
       let solvedItems=[],restartRequests=[];
       let savedItems=[],favoriteRequests=[];
       if(path==='/dashboard/favorites'){
        savedItems=[{Id:103,Title:'Fixture saved '+(locale==='ar'?'مسألة':'problem'),StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',Points:10,IsSolved:false,HasAttempted:false,IsFavorite:true}];
        await page.route(url=>url.pathname==='/api/users/favorites'||url.pathname==='/api/users/favorite/toggle',async route=>{
         const req=route.request();
         const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'X-Total-Count','x-total-count':String(savedItems.length)};
         if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
         if(req.method()==='GET')return route.fulfill({status:200,headers,json:{Success:true,Data:savedItems}});
         if(req.method()==='POST'){
          const body=req.postDataJSON();favoriteRequests.push(body);
          if(body.ProblemId!==103||body.IsFavorite!==false)return route.fulfill({status:400,headers});
          savedItems=[];
          return route.fulfill({status:200,headers,json:{Success:true,Data:{IsFavorite:false}}});
         }
         return route.fulfill({status:405,headers});
        });
       }
       if(path==='/dashboard/error-notebook'){
        const items=[104,105].map((Id,index)=>({Id,Title:'Fixture review '+Id,StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',AttemptCount:3,IncorrectAttempts:2,CorrectAttempts:1,MasteryStatus:'NeedsReview',IsArchived:false,NextReviewAt:index===0?'2026-01-01T10:00:00Z':'2027-01-01T10:00:00Z',LastAttemptAt:'2026-01-01T09:00:00Z'}));
        await page.route(url=>url.pathname==='/api/users/error-notebook',async route=>{
         const dueOnly=new URL(route.request().url()).searchParams.get('dueOnly')==='true';
         const rows=dueOnly?items.slice(0,1):items;
         const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','access-control-expose-headers':'X-Total-Count,X-Due-Count','x-total-count':String(rows.length),'x-due-count':'1'};
         if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
         return route.fulfill({status:200,headers,json:{Success:true,Data:rows}});
        });
       }
       if(path==='/dashboard/solved'){
        solvedItems=[101,102].map(Id=>({Id,Title:locale==='ar'?'حل المعادلة $2x+7=19$':'Solve $2x+7=19$',StageId:1,StageName:locale==='ar'?'الابتدائية':'Primary',CategoryId:1,CategoryName:locale==='ar'?'الأعداد':'Numbers',Points:10,IsSolved:true,HasAttempted:true}));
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
       if(path==='/stages'||path==='/'){
        const stageGrid=page.locator('[data-public-stage-grid]');
        await stageGrid.waitFor({timeout:15000});
        assert.equal(await stageGrid.locator('[data-public-stage-card]').count(),publicStages.length);
        for(const stage of publicStages){
         const card=page.locator('a[href="/'+locale+'/stages/'+stage.Id+'"]').filter({has:page.getByRole('heading',{name:locale==='ar'?stage.NameAr:stage.NameEn,exact:true})});
         await card.waitFor({state:'visible',timeout:10000});
         assert.equal(await card.count(),1,'Each public stage must have one linked card');
         const stageText=await card.evaluate(el=>{const h=el.querySelector('h3'),a=el.querySelector('[data-stage-explore]'),svg=a.querySelector('svg'),s=getComputedStyle(el);return {heading:getComputedStyle(h).color,action:getComputedStyle(a).color,foreground:s.color,arrow:getComputedStyle(svg).color,accent:s.getPropertyValue('--stage-color').trim().toLowerCase(),motion:getComputedStyle(h).animationName,inline:h.style.color||a.style.color};});
         assert.equal(stageText.accent,['#087e99','#c05b18','#21785f','#7937c3'][stage.Order-1]);
         assert.equal(stageText.heading,stageText.action,'Stage heading and explore label are neutral');
         assert.notEqual(stageText.arrow,stageText.action,'Explore arrow carries the stage accent');
         assert.equal(stageText.motion,'none','Stage names are not animated titles');
         assert.equal(stageText.inline,'','No inline text color override');
        }
       }
       if(path==='/'||path==='/about'){
        const metrics=page.locator('[data-architecture-metrics]');
        await metrics.getByText(new Intl.NumberFormat(locale).format(1600),{exact:true}).waitFor({timeout:15000});
        assert.equal(await metrics.count(),1);
        assert.equal(await metrics.locator('strong').count(),4);
        const references=page.locator('[data-architecture-references]');
        assert.equal(await references.count(),1);
        assert.equal(await references.locator('a').count(),4);
        assert.equal(await references.locator('#curriculum-references-title').count(),1);
        const referenceAccent=references.locator('h2 .sr-title-accent');
        assert.equal(await referenceAccent.textContent(),locale==='ar'?'العالمية':'references');
        const waveStyle=el=>{const s=getComputedStyle(el);return {animation:s.animationName,background:s.backgroundImage,size:s.backgroundSize,clip:s.backgroundClip,duration:s.animationDuration,decoration:s.textDecorationLine};};
        const referenceStyle=await referenceAccent.evaluate(waveStyle);
        assert.equal(referenceStyle.animation,'mw-title-wave','Editorial title uses the original hero wave');
        assert.equal(referenceStyle.decoration,'none','No underline on animated brand words');
        if(path==='/'){
         const heroWord=page.locator('[data-architecture-hero] h1 .sr-title-accent');
         assert.deepEqual(referenceStyle,await heroWord.evaluate(waveStyle),'Reference emphasis must match hero');
         const stageWord=page.locator('[data-architecture-stages] h2 .sr-title-accent');
         await stageWord.waitFor({timeout:15000});
         assert.deepEqual(await stageWord.evaluate(waveStyle),referenceStyle,'Stage emphasis must match hero');
         await page.emulateMedia({reducedMotion:'reduce'});
         for(const word of [heroWord,referenceAccent,stageWord]){
          assert.equal(await word.evaluate(el=>getComputedStyle(el).animationName),'none');
          assert.equal(await word.evaluate(el=>getComputedStyle(el).backgroundClip),'text');
         }
         await page.emulateMedia({reducedMotion:'no-preference'});
        }
        assert.equal(await metrics.locator('h2').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
        assert.equal(await metrics.locator('h2 .sr-title-accent,h2.text-gradient-math').count(),0,'No wave on the dark statistics block');
        assert.equal(await page.locator('.home-impact-section').count(),0,'Public pages must not fall back to the legacy impact layout');
       }
       if(path==='/privacy'){
        const ledger=page.locator('[data-privacy-ledger]');
        assert.equal(await ledger.locator('article').count(),8);
        assert.equal(await ledger.locator('article h2').count(),8);
        assert.equal(await ledger.locator('a[href="/'+locale+'/contact"]').count(),1);
        assert(await ledger.locator('article').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Privacy text overflow');
       }
       if(role==='Admin'&&['/admin','/admin/stages','/admin/users','/admin/supervisors','/admin/analytics','/admin/engagement/students','/admin/settings','/admin/notifications','/admin/premium-codes'].includes(path)){
        const frame=page.locator('[data-admin-atlas],[data-admin-content-index],[data-admin-directory],[data-admin-report],[data-admin-operations]').first();
        const title=frame.locator('h1').first();
        await title.waitFor({timeout:15000});
        const grid=await title.evaluate(el=>{
          let parent=el.parentElement;
          while(parent&&!getComputedStyle(parent,'::before').backgroundSize.includes('28px'))parent=parent.parentElement;
          if(!parent)return null;
          return {background:getComputedStyle(parent,'::before').backgroundImage,size:getComputedStyle(parent,'::before').backgroundSize,color:getComputedStyle(el).color,overflow:parent.scrollWidth-parent.clientWidth};
        });
        assert(grid&&grid.background.includes('linear-gradient')&&grid.size.includes('28px'),'Staff heading uses mathematical grid '+path);
        assert.equal(grid.color,'rgb(255, 255, 255)','Staff title contrast');
        assert(grid.overflow<=1,'Staff title and management actions fit '+path);
        assert.equal(await page.locator('footer').count(),0,'Staff workspace must not display marketing footer');
       }
       if(path==='/admin'){
        const atlas=page.locator('[data-admin-atlas]');
        const metrics=atlas.locator('[data-admin-metrics]');
        await metrics.waitFor({timeout:15000});
        assert.equal(await metrics.locator('section').count(),4);
        const values=await metrics.locator('section strong').allTextContents();
        assert.deepEqual(values.map(v=>v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))),['12','4','6','2']);
        assert(await metrics.locator('section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Admin metric overflow');
        assert.equal(await atlas.locator('a[href*="/admin/engagement?stageId=1"]').count(),1);
        if(width>=1024){
          const sidebar=page.locator('[data-admin-sidebar]');
          const nav=sidebar.locator('[data-admin-navigation]');
          assert.equal(await nav.locator('section').count(),3);
          assert.equal(await nav.locator('a').count(),9);
          assert.equal(await nav.locator('[aria-current="page"]').count(),1);
          const toggle=sidebar.locator('button[aria-expanded]').first();
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          assert.equal(await nav.locator('a').count(),9);
          await toggle.click();
        }
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-admin-atlas.png',fullPage:true,animations:'disabled'});
       }
       if(path==='/admin/stages'){
        const stages=page.locator('[data-admin-content-index="stages"]');
        const gradeLink=stages.locator('a[href*="/admin/learning-tracks?stageId=1"]').first();
        await gradeLink.waitFor({timeout:15000});
        await gradeLink.click();
        const tracks=page.locator('[data-admin-content-index="tracks"]');
        const topicLink=tracks.locator('a[href*="/admin/categories?stageId=1&trackId=1"]').first();
        await topicLink.waitFor({timeout:15000});
        await topicLink.click();
        const topics=page.locator('[data-admin-content-index="topics"]');
        const editorialLink=topics.locator('a[href*="/admin/editorial?stageId=1&trackId=1&categoryId=1"]').first();
        await editorialLink.waitFor({timeout:15000});
        await editorialLink.click();
        const editor=page.locator('[data-editorial-studio="admin"]');
        await editor.getByText(locale==='ar'?'مسألة اختبارية':'Fixture editorial problem',{exact:true}).waitFor({timeout:15000});
        assert.equal(await editor.getByRole('button',{name:locale==='ar'?'إضافة مسألة':'Add problem',exact:true}).count(),1);
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-editorial.png',fullPage:true,animations:'disabled'});
       }
       if(path==='/admin/analytics'){
        const report=page.locator('[data-admin-report="analytics"]');
        const metrics=report.locator('[data-admin-report-metrics]');
        await metrics.getByText('80%',{exact:true}).waitFor({timeout:15000});
        assert.equal(await metrics.locator(':scope > div').count(),6);
        assert(await metrics.locator(':scope > div').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Admin report metrics overflow');
       }
       if(path==='/admin/engagement/students'){
        const report=page.locator('[data-admin-report="students"]');
        await report.getByRole('button',{name:'Fixture monitored learner',exact:true}).filter({hasText:'Fixture monitored learner'}).first().waitFor({timeout:15000});
        assert.equal(await report.getByRole('tab').count(),2);
       }
       if(path==='/admin/users'){
        const directory=page.locator('[data-admin-directory="learners"]');
        await directory.waitFor();
        const active=directory.getByRole('checkbox',{name:(locale==='ar'?'اختيار الطالب: ':'Select learner: ')+'Fixture Premium Learner',exact:true}).and(directory.locator('input:visible'));
        const inactive=directory.getByRole('checkbox',{name:(locale==='ar'?'اختيار الطالب: ':'Select learner: ')+'Fixture Free Learner',exact:true}).and(directory.locator('input:visible'));
        await active.waitFor({timeout:15000});
        assert(await inactive.isDisabled(),'Inactive learner must not be selectable');
        await active.check();
        assert(await active.isChecked());
        await active.uncheck();
        await page.locator('a[href="/'+locale+'/admin/users/101"]:visible').filter({hasText:'Fixture Premium Learner'}).waitFor({timeout:15000});
       }
       if(path==='/admin/supervisors'){
        await page.locator('[data-admin-directory="supervisors"]').waitFor();
        const staff=page.locator('article').filter({has:page.getByRole('heading',{name:'Fixture Content Supervisor',exact:true})});
        await staff.waitFor({timeout:15000});
        assert.equal(await staff.locator('[data-supervisor-permissions] input[type="checkbox"]').count(),6);
        assert(await staff.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Supervisor permission row overflow');
        const edit=staff.getByRole('checkbox',{name:locale==='ar'?'إضافة وتعديل مسائله':'Add/edit own problems',exact:true});
        const submit=staff.getByRole('checkbox',{name:locale==='ar'?'إرسال للمراجعة':'Submit for review',exact:true});
        assert(await edit.isChecked()&&await submit.isChecked(),'Supervisor capabilities must match server');
        await edit.uncheck();
        assert(!(await submit.isChecked())&&await submit.isDisabled(),'Submission requires edit permission');
        await edit.check();
        await submit.check();
       }
       if(path==='/admin/settings'){
        const studio=page.locator('[data-admin-operations="settings"]');
        await studio.getByRole('tab').first().waitFor({timeout:15000});
        assert.equal(await studio.getByRole('tab').count(),4);
       }
       if(path==='/admin/notifications'){
        const studio=page.locator('[data-admin-operations="notifications"]');
        const all=studio.getByRole('radio',{name:locale==='ar'?'جميع الطلاب':'All students',exact:true});
        await all.waitFor({timeout:15000});
        await all.check();
        assert(await studio.getByRole('radio',{name:locale==='ar'?/إشعار مع بريد إلكتروني/:/Notice with email/}).isDisabled(),'Bulk email must remain unavailable');
        assert(await studio.getByRole('radio',{name:locale==='ar'?'إشعار داخل التطبيق':'In-app notice',exact:true}).isChecked());
        const version=studio.getByRole('textbox',{name:locale==='ar'?'رقم الإصدار المعروض':'Version label',exact:true});
        await version.waitFor({timeout:15000});
        assert.equal(await version.inputValue(),'1.4.2');
        await studio.getByRole('button',{name:'App Store',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('input[placeholder="1.4.0"]')?.value==='1.4.3');
        await version.fill('1.4.4');
        const enabled=studio.getByRole('checkbox',{name:locale==='ar'?'تفعيل تنبيهات التحديث':'Enable update prompts',exact:true});
        assert(await enabled.isDisabled(),'Version edits require store confirmation again');
        assert.equal(await enabled.isChecked(),false);
        // No release policy is saved and no notification is sent.
       }
       if(path==='/admin/premium-codes'){
        await page.locator('[data-admin-operations="codes"]').waitFor();
        await page.getByPlaceholder(locale==='ar'?'كود تجربة إطلاق MathSuper':'MathSuper launch promotion',{exact:true}).waitFor({timeout:10000});
        const expired=page.getByRole('checkbox',{name:(locale==='ar'?'تحديد ':'Select ')+'Fixture expired code',exact:true});
        await expired.waitFor({timeout:15000});
        assert.equal(await page.getByRole('checkbox',{name:(locale==='ar'?'تحديد ':'Select ')+'Fixture redeemed code',exact:true}).count(),0,'Active redeemed code must not be selectable');
        await expired.check();
        await page.getByRole('button',{name:locale==='ar'?'حذف المحدد (1)':'Delete selected (1)',exact:true}).click();
        const dialog=page.getByRole('dialog');
        await dialog.waitFor({timeout:10000});
        await page.screenshot({path:'mobile-browser-results/'+tag+'-delete-confirm.png',fullPage:true,animations:'disabled'});
        await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        await expired.uncheck();
       }
       if(path==='/dashboard/achievements'){
        const gallery=page.locator('[data-achievement-gallery="full"]');
        await gallery.locator('[data-badge-state="earned"]').waitFor({timeout:15000});
        assert.equal(await gallery.locator('[data-badge-state]').count(),3);
        assert.equal(await gallery.locator('[data-badge-state="pending"]').count(),2);
        assert.equal(await gallery.locator('[data-badge-state="earned"] [role="progressbar"]').getAttribute('aria-valuenow'),'5');
        assert(await gallery.locator('[data-badge-state]').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Badge card overflow');
        assert.equal(await gallery.locator('[data-badge-state]').first().evaluate(el=>getComputedStyle(el.parentElement.parentElement).backgroundColor),'rgba(0, 0, 0, 0)','Incomplete achievement grid must remain transparent');
       }
       if(path==='/dashboard/categories/1/1'&&role==='Student'){
        await page.locator('[data-topic-practice] [data-student-grid-header="topics"] h1').waitFor({timeout:15000});
        await page.getByRole('searchbox',{name:locale==='ar'?'البحث في مسائل الفئة':'Search topic problems'}).waitFor({timeout:15000});
        assert.equal(await page.locator('[data-topic-learning-guide]').count(),0,'Practice list must not add an unrequested learning guide');
        assert.equal(await page.getByRole('checkbox',{name:locale==='ar'?'إخفاء المحلولة':'Hide solved'}).count(),1);
       }
       if(path==='/dashboard/analytics'){
        const grade=page.locator('[data-current-grade-report]');
        await grade.waitFor({timeout:15000});
        const reportTitle=page.locator('[data-report-header][data-student-grid-header="journey"] h1');
        await reportTitle.waitFor({timeout:15000});
        assert.equal(await reportTitle.textContent(),locale==='ar'?'رحلتي التعليمية':'My Learning Journey');
        assert.equal(await grade.getAttribute('data-journey-presentation'),'early');
        assert.equal((await grade.locator('[data-journey-recommendation] [data-journey-continue-label]').innerText()).trim(),locale==='ar'?'استمر':'Continue');
        const dock=await grade.locator('[data-journey-continue-label]').evaluate(el=>{const b=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect(),name=el.closest('[data-journey-station]').querySelector('h3').getBoundingClientRect();return {center:Math.abs((b.left+b.right-p.left-p.right)/2),edge:Math.abs(b.top-p.bottom),clear:b.bottom<=name.top,opaque:getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'};});
        assert(dock.center<2&&dock.edge<15&&dock.clear&&dock.opaque,'Continue must dock at the platform edge without overlapping the label');
        assert.equal(await grade.locator('[data-journey-recommendation][data-journey-station]').count(),1,'Recommendation is the station itself');
        assert.equal(await grade.locator('[data-journey-sequence]').count(),0);
        assert.equal(await reportTitle.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
        const gradeMetrics=grade.locator('[data-grade-metrics]');
        assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['72.7%','70']);
        assert.equal(await grade.locator('[data-journey-solved]').innerText(),'7 / 142');
        assert.equal(await grade.locator('[data-journey-percent]').innerText(),'4.9%');
        assert.equal(await grade.locator('[data-journey-station]').count(),4);
        assert.equal(await grade.locator('[data-journey-summary] [data-grade-metrics]').count(),1,'Metrics must be inside the summary');
        assert.equal(await grade.locator('[data-journey-summary] [data-report-export-actions]').count(),1,'Premium download remains inside summary');
        assert.equal(await grade.locator('[data-journey-summary]').evaluate(el=>getComputedStyle(el).backgroundImage),'none','Summary does not repeat the page header grid');
        const map=grade.locator('[data-journey-map]');
        assert.equal(await map.locator('svg[data-map-rail]').count(),4);
        const locations=await map.locator('[data-world-art]').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};}));
        assert(Math.abs(locations[0].x-locations[1].x)>30,'Map worlds alternate sides');
        assert(Math.abs(locations[0].x-locations[2].x)<2,'Map returns to original side');
        assert(locale==='ar'?locations[0].x>locations[1].x:locations[0].x<locations[1].x,'Logical trail direction mirrors RTL');
        const aligned=await map.locator('[data-journey-station]').evaluateAll(nodes=>nodes.map(n=>{
          const art=n.querySelector('[data-world-art]'), name=n.querySelector('h3'), ratio=n.querySelector('strong bdi');
          const center=el=>{const r=el.getBoundingClientRect();return r.x+r.width/2;};
          return {name:Math.abs(center(art)-center(name)),ratio:Math.abs(center(name)-center(ratio)),direction:getComputedStyle(ratio).direction,aligned:getComputedStyle(name).textAlign};
        }));
        assert(aligned.every(n=>n.name<3&&n.ratio<45&&n.direction==='ltr'&&n.aligned==='center'),'Topic label and mathematical ratio must remain grouped in both reading directions');
        assert.equal(await grade.locator('[data-map-start]').count(),1);
        assert.equal(await grade.locator('[data-map-finish]').count(),1);
        assert(await map.locator('[data-journey-station] h3').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n.parentElement).backgroundColor==='rgba(0, 0, 0, 0)')),'Station labels must have no dark rectangular background');

        assert.equal(await grade.locator('[data-journey-station][data-current=true]').count(),1);
        assert.equal(await grade.locator('[data-world-art]').count(),4,'Actual topic worlds must render');
        assert.equal(await grade.locator('[data-world-current=true]').count(),1);
        const activeWorld=grade.locator('[data-journey-station][data-current=true] [data-world-entry]');
        assert.equal(await activeWorld.count(),1);
        assert.equal(await activeWorld.getAttribute('href'),'/'+locale+'/dashboard/categories/1/1');
        assert.equal(await activeWorld.locator('[data-world-art]').count(),1,'The actual world illustration is part of the navigation link');
        const dial=activeWorld.locator('[data-world-progress]');
        assert(Math.abs(Number(await dial.getAttribute('data-world-progress'))-7/138*100)<.01,'Dial uses actual topic completion');
        await activeWorld.focus();
        assert(await activeWorld.evaluate(el=>document.activeElement===el),'Actual station is keyboard focusable');
        assert.equal(await activeWorld.evaluate(el=>el.querySelector('[data-world-art] svg').getAttribute('viewBox')),'0 0 120 120');
        assert.equal(await grade.locator('[data-journey-recommendation] a').getAttribute('href'),'/'+locale+'/dashboard/categories/1/1','Continuation stays in the selected track and suggested topic');
        assert.equal(await grade.locator('table,time').count(),0,'No table or recent activity in journey');
        assert.equal(await page.locator('[data-report-view]').count(),0,'One journey, no duplicate tab');
        const zero=grade.locator('[data-journey-station]').filter({hasText:locale==='ar'?'فئة بدقة صفرية':'Zero accuracy topic'});
        assert.equal(await zero.getAttribute('data-started'),'true','Wrong attempts still indicate exploration');
        const unattempted=grade.locator('[data-journey-station]').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'});
        assert.equal(await unattempted.getAttribute('data-started'),'false','Unattempted is not weakness');
        await grade.locator('summary').click();
        assert(await grade.getByText(locale==='ar'?'يتضمن التدريب المشترك للمرحلة ضمن مسائل صفك.':'Includes shared stage practice filtered to your grade.',{exact:false}).isVisible(),'Shared scope explanation missing');
        await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
        for(const ratio of await grade.locator('bdi[dir="ltr"]').filter({hasText:/^\d+ \/ \d+$/}).all()){
          assert(await ratio.evaluate(el=>{const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode()){if(walker.currentNode.length)nodes.push(walker.currentNode);}if(!nodes.length)return false;const a=nodes[0],z=nodes[nodes.length-1];const first=document.createRange(),last=document.createRange();first.setStart(a,0);first.setEnd(a,1);last.setStart(z,z.length-1);last.setEnd(z,z.length);const f=first.getBoundingClientRect(),l=last.getBoundingClientRect();return getComputedStyle(el).direction==='ltr'&&f.left<l.left&&Math.abs(f.top-l.top)<2;}),'Solved numerator must appear before denominator');
        }
       }
       const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
       assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
       assert.equal(pageErrors.length,0,pageErrors.join('; '));
       if(path==='/forgot-password'){
        const recovery=page.locator('[data-password-recovery]');
        await recovery.waitFor({timeout:10000});
        assert.equal(await page.locator('main main').count(),0,'Recovery must use the shared main landmark');
        // A second direct load exercises the previously intermittent hydration path.
        await page.reload({waitUntil:'domcontentloaded'});
        await recovery.waitFor({timeout:10000});
        const email=recovery.locator('input[type=email]');
        const submit=recovery.getByRole('button',{name:locale==='ar'?'طلب رابط الاستعادة':'Request recovery link',exact:true});
        await recovery.locator('input[type=email]:enabled').waitFor({timeout:10000});
        await email.fill('not-registered@example.invalid');
        assert(await submit.isEnabled(),'Local recovery fixture must be ready without external CAPTCHA');
        {
         const [reply]=await Promise.all([
          page.waitForResponse(response=>new URL(response.url()).pathname==='/api/auth/forgot-password'&&response.request().method()==='POST',{timeout:10000}),
          submit.click()
         ]);
         assert.equal(reply.request().postDataJSON().Email,'not-registered@example.invalid','Recovery must submit the actual entered address');
         assert.equal(reply.status(),404,'Unknown email fixture must return the expected response');
         await page.getByRole('alert').filter({hasText:locale==='ar'?'البريد الإلكتروني غير مستخدم في المنصة.':'This email is not registered on the platform.'}).waitFor({timeout:10000});
         assert.equal(await email.inputValue(),'not-registered@example.invalid');
         console.log('PASS recovery unknown email',locale,width,scheme);
        }
       }
       if(path==='/premium'||path==='/dashboard/upgrade'){
        const comparison=page.locator('[data-plan-comparison]');
        await comparison.waitFor();
        const planTitle=page.locator(path==='/dashboard/upgrade'?'[data-student-grid-header] h1':'h1 .sr-title-accent');
        const expectedTitle=path==='/dashboard/upgrade'?(locale==='ar'?'ترقية الحساب':'Account upgrade'):(locale==='ar'?'الباقات':'Plans');
        assert.equal(await planTitle.textContent(),expectedTitle);
        if(path==='/premium'){
         assert.deepEqual(await planTitle.evaluate(el=>{const s=getComputedStyle(el);return [s.animationName,s.animationDuration,s.backgroundClip,s.textDecorationLine];}),['mw-title-wave','12s','text','none']);
         await page.emulateMedia({reducedMotion:'reduce'});
         assert.equal(await planTitle.evaluate(el=>getComputedStyle(el).animationName),'none');
         assert.equal(await planTitle.evaluate(el=>getComputedStyle(el).backgroundClip),'text');
         await page.emulateMedia({reducedMotion:'no-preference'});
        }else assert.equal(await planTitle.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
        assert.equal(await comparison.locator('[data-plan-tier]').count(),2);
        assert.equal(await comparison.locator('[data-plan-tier="free"] li').count(),3);
        assert.equal(await comparison.locator('[data-plan-tier="premium"] li').count(),8,'The comparison must show the same eight benefits before and after authentication');
        const examBenefit=comparison.locator('[data-plan-tier="premium"] li').filter({has:page.locator('[data-plan-feature-icon="exams"]')});
        assert.equal(await examBenefit.count(),1);
        assert((await examBenefit.innerText()).includes(locale==='ar'?'عند إتاحة الميزة':'when available'),'Do not promise an enabled exam capability without an availability check');
        assert.deepEqual(await comparison.locator('[data-plan-tier="premium"] [data-plan-feature-icon]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-plan-feature-icon'))),['practice','topics','hints','documents','analytics','challenge','exams','adfree']);
        const premiumIcon=comparison.locator('[data-plan-tier="premium"] [data-plan-feature-icon="practice"]');
        assert.equal(await premiumIcon.evaluate(el=>getComputedStyle(el).color),scheme==='dark'?'rgb(255, 215, 0)':'rgb(245, 197, 24)','Premium icons match original emblem gold');
        assert.equal(await premiumIcon.evaluate(el=>el.getBoundingClientRect().width),16,'Compact premium feature glyph');
        assert(await comparison.locator('li').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Plan feature overflow');
        if(path==='/dashboard/upgrade'){
          await comparison.locator('[data-plan-tier="premium"][data-current-plan="true"]').waitFor({timeout:15000});
          assert.equal(await comparison.locator('a[href="/'+locale+'/dashboard/analytics"]').count(),1);
        }else assert.equal(await comparison.locator('[data-current-plan="true"]').count(),0);
       }
       if(['/login','/register','/forgot-password'].includes(path)){
        assert.equal(await page.locator('.mw-auth-shell .mw-auth-panel').count(),1,'Account pages must use the shared auth surface');
        assert.equal(await page.locator('.mw-auth-panel h1.text-gradient-math').count(),1,'Preserve animated brand title');
       }
       if(path==='/contact'){
        assert.equal(await page.locator('.mw-contact-panel').count(),2,'Contact panels must use the shared surface');
        await page.locator('a[href="mailto:support@example.invalid"]').first().waitFor({timeout:10000});
        await page.locator('a[href="tel:+31200000000"]').first().waitFor({timeout:10000});
        const contactSocial=page.locator('section.mw-contact-panel [data-social-brand-link]');
        const footerSocial=page.locator('footer[data-architecture-footer] [data-social-brand-link]');
        await contactSocial.last().waitFor({timeout:15000});
        await footerSocial.last().waitFor({timeout:15000});
        const socialStyle=nodes=>nodes.map(el=>{const s=getComputedStyle(el),i=getComputedStyle(el.querySelector('svg'));return {href:el.getAttribute('href'),label:el.getAttribute('aria-label'),target:el.target,rel:el.rel,width:s.width,height:s.height,radius:s.borderRadius,color:s.color,border:s.borderColor,iconWidth:i.width,iconHeight:i.height};});
        const buttons=await contactSocial.evaluateAll(socialStyle);
        assert.equal(buttons.length,4);
        assert.deepEqual(buttons,await footerSocial.evaluateAll(socialStyle),'Contact and footer social controls must match');
        assert(buttons.every(b=>b.radius==='0px'&&b.width==='44px'&&b.height==='44px'&&b.label&&b.target==='_blank'&&b.rel.includes('noopener')),'Square accessible social targets');
        const contactFirst=contactSocial.first(),footerFirst=footerSocial.first();
        await contactFirst.focus();
        const focusStyle=el=>{const s=getComputedStyle(el);return [s.backgroundImage,s.color,s.borderColor];};
        const focused=await contactFirst.evaluate(focusStyle);
        await footerFirst.focus();
        assert.deepEqual(await footerFirst.evaluate(focusStyle),focused,'Identical keyboard focus style');
        assert(focused[0].includes('linear-gradient'),'Brand gradient on focus');
        await footerFirst.blur();
       }
       if(path==='/dashboard/favorites'){
        const collection=page.locator('[data-practice-collection="favorites"]');
        await collection.locator('article').first().waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),1);
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-collection.png',fullPage:true,animations:'disabled'});
        const response=page.waitForResponse(r=>r.url().endsWith('/api/users/favorite/toggle')&&r.request().method()==='POST');
        const remove=collection.locator('article [data-remove-favorite]');
        await remove.waitFor({state:'visible'});
        assert((await remove.getAttribute('aria-label'))?.trim(),'Favorite removal has an accessible name');
        assert.equal((await remove.innerText()).trim(),'','Compact removal uses icon-only control');
        const card=collection.locator('article').first();
        assert.equal(await card.getAttribute('data-compact-collection'),'true');
        assert.equal(await card.getByText('Primary',{exact:true}).count(),0);
        assert.equal(await card.getByText('Numbers',{exact:true}).count(),1);
        assert((await remove.boundingBox()).width>=44,'Accessible removal target');
        const header=collection.locator('[data-student-grid-header]');
        const geometry=await header.evaluate(el=>{const a=el.firstElementChild.getBoundingClientRect(),b=el.lastElementChild.getBoundingClientRect();return getComputedStyle(el).direction==='rtl'?b.right<=a.left+1:a.right<=b.left+1;});
        assert(geometry,'Artwork remains at logical end, including narrow RTL');
        await remove.click();
        assert.equal((await response).status(),200);
        await collection.locator('article').first().waitFor({state:'hidden',timeout:15000});
        assert.equal(favoriteRequests.length,1);
       }
       if(path==='/dashboard/error-notebook'){
        const collection=page.locator('[data-practice-collection="errors"]');
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),2);
        const firstReview=collection.locator('article').first();
        assert.equal(await firstReview.getByText('Primary',{exact:true}).count(),0,'Current-stage cards should not repeat stage label');
        assert.equal(await firstReview.getByText('Numbers',{exact:true}).count(),1,'Category must remain visible');
        assert((await firstReview.locator('a').last().boundingBox()).height>=48,'Review CTA must be a full-size touch target');
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-collection.png',fullPage:true,animations:'disabled'});
        const due=collection.locator('button[aria-pressed]').first();
        await due.click();
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({state:'hidden',timeout:15000});
        await collection.getByText('Fixture review 104',{exact:true}).waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),1);
        await due.click();
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({timeout:15000});
       }
       if(path==='/dashboard/solved'){
        await page.locator('[data-practice-collection="solved"]').waitFor();
        const individual=page.getByRole('button',{name:locale==='ar'?'إعادة التدريب':'Restart practice',exact:true});
        const bulk=page.getByRole('button',{name:locale==='ar'?'إعادة تدريب جميع المحلولة':'Restart all solved',exact:true});
        await individual.first().waitFor({timeout:15000});
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.getAttribute('aria-label')===text).length===2,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(await individual.count(),2,'Two initial solved cards');
        const compact=page.locator('[data-practice-collection="solved"] article[data-compact-collection=true]');
        assert.equal(await compact.count(),2);
        assert.equal(await compact.first().getByText(locale==='ar'?'الابتدائية':'Primary',{exact:true}).count(),0);
        assert.equal(await compact.first().getByText(locale==='ar'?'الأعداد':'Numbers',{exact:true}).count(),1);
        const reward=page.locator('.mw-points-chip').first();
        await reward.waitFor({state:'visible'});
        const colors=await reward.evaluate(el=>({text:getComputedStyle(el).color,icon:getComputedStyle(el.querySelector('.mw-reward-icon')).color,background:getComputedStyle(el).backgroundColor}));
        assert.equal(colors.text,scheme==='dark'?'rgb(255, 215, 0)':'rgb(245, 197, 24)');
        assert.equal(colors.icon,colors.text,'Reward number and star must share color');
        assert.equal(colors.background,'rgba(0, 0, 0, 0)','No reward chip background');
        await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>!b.disabled&&/Restart practice|إعادة التدريب/.test(b.getAttribute('aria-label')||'')));
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await individual.first().click();
        const dialog=page.getByRole('dialog');
        assert.equal(await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).count(),0);
        await dialog.locator('[data-dialog-close]').click();
        await dialog.waitFor({state:'hidden'});
        assert.equal(restartRequests.length,0,'Cancel must never submit a reset');
        await individual.first().click();
        const singleResponse=page.waitForResponse(r=>r.url().endsWith('/api/users/practice/reset-solved')&&r.request().method()==='POST');
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        assert.equal((await singleResponse).status(),200);
        await dialog.waitFor({state:'hidden'});
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.getAttribute('aria-label')===text).length===1,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(restartRequests.length,1);assert.equal(restartRequests[0].ProblemId,101);
        await bulk.click();
        await dialog.getByText(locale==='ar'?'إعادة تدريب جميع المسائل المحلولة في صفك الحالي؟':'Restart all solved questions in your current grade?',{exact:false}).waitFor();
        const bulkResponse=page.waitForResponse(r=>r.url().endsWith('/api/users/practice/reset-solved')&&r.request().method()==='POST');
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        assert.equal((await bulkResponse).status(),200);
        await dialog.waitFor({state:'hidden'});
        await bulk.waitFor({state:'hidden',timeout:15000});
        assert.equal(restartRequests.length,2,'Exactly two confirmed reset requests');assert.equal(restartRequests[1].ProblemId,undefined);
        assert.equal(await individual.count(),0);
        console.log('PASS solved reset cancel, single and bulk',locale,width,scheme);
       }
       if(role==='Student'&&['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/error-notebook','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings','/dashboard/upgrade'].includes(path)){
        const shell=page.locator('[data-student-workspace-content]');
        const header=shell.locator('[data-student-grid-header]');
        await header.first().waitFor({timeout:15000});
        assert.equal(await header.count(),1,'One page-level grid title: '+path);
        const frame=await header.evaluate(el=>{
          const shell=el.closest('[data-student-workspace-content]');
          const h=el.getBoundingClientRect(),s=shell.getBoundingClientRect();
          const probe=document.createElement('div');probe.style.paddingInline='var(--mw-student-page-padding)';shell.appendChild(probe);
          const padding=parseFloat(getComputedStyle(probe).paddingInlineStart);probe.remove();
          const grid=getComputedStyle(el,'::before');
          return {left:h.left-s.left,right:s.right-h.right,padding,grid:grid.backgroundImage,size:grid.backgroundSize,shellWidth:s.width};
        });
        const expected=frame.padding+Math.max(0,(frame.shellWidth-1480)/2);
        assert(Math.abs(frame.left-expected)<=2&&Math.abs(frame.right-expected)<=2,'Shared home frame '+path+' '+JSON.stringify(frame));
        assert(frame.grid.includes('linear-gradient')&&frame.size.includes('28px'),'Internal mathematical grid on '+path);
        assert.equal(await page.locator('footer').count(),0,'No marketing footer inside dashboard');
        if(width>=1024)assert(await page.locator('[data-student-sidebar]').isVisible(),'Desktop student sidebar');
       }
       if(path==='/dashboard'){
        const shortcuts=page.locator('[data-student-shortcuts]');
        await shortcuts.waitFor({timeout:15000});
        const journey=shortcuts.locator('a[href$="/dashboard/analytics"]');
        const favorites=shortcuts.locator('a[href$="/dashboard/favorites"]');
        assert.equal(await favorites.count(),1,'Favorites remains in shortcuts');
        const label=journey.locator('[data-shortcut-label]');
        assert.equal(await label.innerText(),locale==='ar'?'رحلتي':'My journey');
        assert(await label.evaluate(el=>{const range=document.createRange();range.selectNodeContents(el);return range.getClientRects().length===1&&el.scrollWidth<=el.clientWidth+1;}),'Journey shortcut fits one line');
        const boxes=await shortcuts.locator('[data-shortcut-label]').evaluateAll(nodes=>nodes.map(el=>({top:el.getBoundingClientRect().top,cardTop:el.closest('a,button').getBoundingClientRect().top})));
        assert(boxes.every(b=>Math.abs((b.top-b.cardTop)-(boxes[0].top-boxes[0].cardTop))<=1),'Shortcut icons and labels align');
       }
       if(path==='/dashboard/daily-challenge'){
        const studio=page.locator('[data-competition-studio="challenge"]');
        const progress=studio.locator('[data-challenge-progress]');
        await progress.getByText('2 / 5',{exact:true}).waitFor({timeout:15000});
        assert.equal(await progress.locator('[data-current="true"]').count(),1);
        assert.equal(await studio.locator('[data-daily-mission][data-student-grid-header="challenge"]').count(),1);
        assert.equal(await studio.locator('[data-state="correct"]').count(),1);
        assert.equal(await studio.locator('[data-state="review"]').count(),1);
        assert.equal(await studio.locator('[data-state="current"][aria-current="step"]').count(),1);
        assert.equal(await studio.locator('[data-state="upcoming"]').count(),2);
        assert.equal(await page.locator('[data-student-workspace-content] [data-competition-studio="challenge"]').count(),1);
        assert.equal(await page.locator('footer').count(),0,'Private challenge must not display marketing footer');
        const layout=await studio.evaluate(el=>({padding:getComputedStyle(el).paddingInlineStart,expected:getComputedStyle(el.closest('[data-student-workspace-content]')).getPropertyValue('--mw-student-page-padding')}));
        assert(layout.expected.trim().length>0,'Workspace must define shared padding token');
        const first=await progress.locator('[data-current]').first().boundingBox(),last=await progress.locator('[data-current]').last().boundingBox();
        assert(locale==='ar'?first.x>last.x:first.x<last.x,'Mission station order follows locale');
        assert.equal(await progress.locator('[data-current]').count(),5,'Mission stations follow the actual daily questions');
        const scene=progress.locator('[data-expedition="daily"]');
        const activePortal=scene.locator('[data-current="true"]');
        const currentLink=activePortal.locator('[data-current-question-link]');
        assert.equal(await currentLink.count(),1);
        assert.equal(await scene.locator('a').count(),1,'Only the actual current question is actionable');
        assert.equal(await currentLink.getAttribute('href'),'/'+locale+'/dashboard/problems/203?daily=2026-12-01&stageId=1&step=2');
        assert.equal(await studio.locator('[data-challenge-next] a[href*="daily="]').getAttribute('href'),await currentLink.getAttribute('href'));
        const primary=studio.locator('[data-challenge-primary]');
        assert.equal(await primary.count(),1,'One primary challenge CTA');
        assert.equal((await primary.innerText()).trim(),locale==='ar'?'تابع التحدي':'Continue challenge');
        assert.equal(await studio.locator('[data-challenge-next] a').count(),1,'No competing journey action in active challenge');
        assert((await primary.boundingBox()).height>=48,'Accessible primary touch target');
        assert(!/\bUTC\b/.test(await studio.innerText()),'No technical timezone jargon in the learner interface');
        await currentLink.focus();
        assert(await currentLink.evaluate(el=>document.activeElement===el));
        assert.equal(await scene.locator('[data-state="upcoming"] a,[data-state="correct"] a,[data-state="review"] a').count(),0);
        if(width===390)await scene.screenshot({path:'mobile-browser-results/'+tag+'-daily-expedition.png',animations:'disabled'});
       }
       if(path==='/dashboard/leaderboard'){
        const studio=page.locator('[data-competition-studio="leaderboard"]');
        await studio.locator('[data-rank="1"][data-current="true"]').waitFor({timeout:15000});
        assert.equal(await studio.locator('[data-rank="2"]').count(),1);
        const defaultRow=page.locator('li').filter({hasText:'Fixture Default'}).last();
        const piRow=page.locator('li').filter({hasText:'Fixture Pi'}).last();
        await defaultRow.locator('[data-avatar-key="circle"]').waitFor({timeout:10000});
        await piRow.locator('[data-avatar-key="pi"]').waitFor({timeout:10000});
        assert.equal(await defaultRow.locator('[data-avatar-key]').count(),1);
        assert.equal(await piRow.locator('[data-avatar-key]').count(),1);
        const points=defaultRow.locator('strong.mw-reward');
        assert.equal(await points.innerText(),'60');
        assert.equal(await points.evaluate(el=>getComputedStyle(el).color),scheme==='dark'?'rgb(255, 215, 0)':'rgb(146, 100, 0)','Leaderboard points need readable gold in both themes');
       }
       if(path==='/dashboard/certificates'){
        const studio=page.locator('[data-account-studio="certificates"]');
        const issued=studio.locator('[data-issued-certificates]');
        await issued.getByText('TEST-CERT-01',{exact:true}).waitFor({timeout:15000});
        assert.equal(await issued.locator('article').count(),1);
        const eligibility=studio.locator('[data-certificate-eligibility]');
        await eligibility.locator('select').selectOption('track');
        const issue=eligibility.getByRole('button',{name:locale==='ar'?'إصدار الشهادة':'Issue certificate',exact:true});
        await issue.waitFor({timeout:15000});
        assert(await issue.isDisabled(),'Ineligible learner cannot issue certificate');
       }
       if(path==='/dashboard/settings'){
        const studio=page.locator('[data-account-studio="settings"]');
        await studio.getByRole('tab').first().waitFor({timeout:15000});
        assert.equal(await studio.getByRole('tab').count(),6);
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
        const topicAtlas=page.locator('[data-topic-atlas]');
        await topicAtlas.waitFor();
        const topicSummary=topicAtlas.locator('[data-topic-summary]');
        assert.equal(await topicSummary.locator('progress').getAttribute('value'),'0');
        await topicSummary.getByText('0 / 20',{exact:true}).waitFor();
        assert(await topicAtlas.locator('[data-topic-atlas-card]').evaluateAll(cards=>cards.every(card=>card.scrollWidth<=card.clientWidth+1)),'Topic atlas card overflow');
        assert.equal(await topicAtlas.locator('[data-topic-atlas-card]').first().evaluate(el=>getComputedStyle(el.parentElement).backgroundColor),'rgba(0, 0, 0, 0)','Incomplete topic grid must remain transparent');
        assert.equal(await page.locator('[data-student-workspace]').getAttribute('data-student-workspace'),'study');
        assert.equal(await page.locator('.math-global-background > svg').evaluate(el=>getComputedStyle(el).opacity),'0.23','Study backdrop must be subdued');
        const glyph=page.locator('[data-topic-geometry="arithmetic"]');
        await glyph.first().waitFor({state:'visible',timeout:10000});
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await card.click();
        await page.waitForURL('**/dashboard/categories/1/1');
       }
       if(path==='/dashboard/exams'){
        const setup=page.locator('[data-exam-setup]');
        await setup.waitFor({timeout:15000});
        assert.equal(await setup.locator('select').count(),3);
        assert(await setup.locator('label').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Exam configuration label overflow');
        assert(await setup.locator('select:visible').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)),'Exam controls must retain touch targets');
        assert.equal(await setup.locator('.mw-filter-field').nth(1).inputValue(),'10');
        const options=setup.locator('[data-exam-options]');
        assert.equal(await options.getAttribute('open'),null,'Optional controls are initially collapsed');
        await options.locator('summary').click();
        assert(await setup.getByText(locale==='ar'?'حد النجاح: 70%':'Pass threshold: 70%',{exact:true}).isVisible());
        await options.locator('summary').click();
        assert.equal(await page.locator('[data-expedition="exam"]').count(),0,'No decorative path before a real exam starts');
        await page.getByRole('button',{name:locale==='ar'?'امتحاناتي وشهاداتي':'My exams and certificates',exact:true}).click();
        await page.getByText(locale==='ar'?'لا توجد امتحانات سابقة.':'No previous exams.',{exact:true}).waitFor({timeout:10000});
       }
       if(path==='/dashboard/categories/1/1'){
        const search=page.getByRole('searchbox',{name:locale==='ar'?'البحث في مسائل الفئة':'Search topic problems'});
        await page.locator('[data-topic-practice]').waitFor();
        await page.getByRole('link').filter({hasText:locale==='ar'?'جمع الأعداد':'Addition'}).waitFor({timeout:15000});
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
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
        const studio=page.locator('[data-problem-studio="student"]');
        await studio.waitFor();
        assert(!((await studio.innerText()).includes('03 / ∞')),'Decorative progress must not imply a real question index');
        assert.equal((await studio.locator('h1').innerText()).trim(),locale==='ar'?'حل المسألة':'Solve the problem','Canonical solve heading, not internal title');
        const options=studio.locator('[data-problem-options] label');
        assert.equal(await options.count(),2,'Historical problem fixture retains two answer options');
        assert.equal(await options.filter({has:page.locator('input[type="radio"]')}).count(),0,'Solved problem cannot be re-answered');
        assert.equal(await options.locator('[data-option-state="correct"]').count(),0,'State belongs to option label, not a nested control');
        assert.equal(await studio.locator('[data-option-state="correct"]').count(),1);
        assert(await options.evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Problem option overflow');
        assert(await options.evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)),'Answer touch target must remain at least 44px');
        assert.equal(await studio.locator('[data-problem-options]').getAttribute('role'),'group','Completed answers must not expose editable radiogroup');
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-problem-studio.png',fullPage:true,animations:'disabled'});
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
        assert(await dialog.getByRole('button',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true}).isDisabled(),'Exhausted successor remains visible but disabled');
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        await page.getByRole('navigation',{name:locale==='ar'?'مسار التنقل':'Breadcrumb',exact:true}).getByRole('link',{name:'Numbers',exact:true}).click();
        await page.waitForURL('**/dashboard/categories/1/1');
        assert.equal(pageErrors.length,0,pageErrors.join('; '));
        console.log('PASS continuation',locale,width,scheme);
       }
       // Keep positive evidence for the changed screens, not just failures.
       if(width===390&&((role==='Student'&&['/dashboard','/dashboard/settings','/dashboard/exams','/dashboard/analytics','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/certificates','/dashboard/leaderboard'].includes(path))||(role==='public'&&['/stages','/premium','/contact'].includes(path))||(role==='Admin'&&['/admin/users','/admin/supervisors','/admin/premium-codes'].includes(path)))){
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
      // This Free fixture is explicitly grade-1. The adaptive early profile
      // uses two larger columns; access restrictions remain identical.
      const presentation=page.locator('[data-student-presentation="early"]');
      assert.equal(await presentation.count(),1,'Grade-one fixture must use early presentation');
      assert.equal(columns,2,'Wide early-grade grid must have two columns');
     }
     await locks.first().getByRole('button').click();
     await page.getByRole('dialog').waitFor({timeout:10000});
     console.log('PASS locked category overlay',locale,width,scheme);
     await page.goto(base+'/'+locale+'/dashboard/achievements',{waitUntil:'domcontentloaded'});
     const gallery=page.locator('[data-achievement-gallery="full"]');
     const lockedBadge=gallery.locator('button').filter({has:page.locator('[data-badge-state="locked"]')});
     await lockedBadge.waitFor({timeout:15000});
     assert.equal(await lockedBadge.count(),1);
     assert.equal(await lockedBadge.locator('[role="progressbar"]').count(),0);
     await lockedBadge.click();
     await page.getByRole('dialog').waitFor({timeout:10000});
     console.log('PASS locked achievement entitlement',locale,width,scheme);
     const reportRequests=[];
     page.on('request',req=>{if(/\/api\/users\/(current-grade-report|premium-analytics)/.test(new URL(req.url()).pathname))reportRequests.push(req.url());});
     await page.goto(base+'/'+locale+'/dashboard/analytics',{waitUntil:'domcontentloaded'});
     await page.getByRole('heading',{name:locale==='ar'?'التحليلات المتقدمة وتحميل التقدم من مزايا Premium':'Advanced analytics and progress downloads are Premium features',exact:true}).waitFor({timeout:15000});
     assert.equal(await page.locator('[data-current-grade-report],[data-report-export-actions],[data-analytics-metrics]').count(),0,'Free account must not display protected report or exports');
     await page.locator('[data-basic-journey]').waitFor();
     assert.equal(await page.locator('[data-basic-journey]').count(),1,'Free account must retain basic journey');
     await page.goto(base+'/'+locale+'/journey',{waitUntil:'domcontentloaded'});
     await page.waitForURL(url=>url.origin===base&&url.pathname==='/'+locale+'/dashboard/analytics',{timeout:15000});
     assert(new URL(page.url()).pathname.endsWith('/dashboard/analytics'),'Legacy journey redirects to canonical dashboard');
     await page.locator('[data-basic-journey]').waitFor();
     assert.deepEqual(reportRequests,[],'Free account must not request protected reports');
     console.log('PASS locked report entitlement',locale,width,scheme);
    }catch(e){errors.push('locked category '+locale+': '+e.message);}
    finally{await context.close();}
   }
   // Capture populated tablet and desktop layouts in each language and theme.
   // Same isolated API fixtures; no deployment or real account is used.
   for(const locale of ['ar','en']){
    for(const width of [768,1440]){
     for(const scheme of ['light','dark']){
      for(const role of ['public','Student','Admin']){
       const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,deviceScaleFactor:1});
       try{
        await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
        if(role!=='public')await context.addCookies([{name:'token',value:token(role),url:base}]);
        const page=await context.newPage();
        const pageErrors=[];
        page.on('pageerror',e=>pageErrors.push(e.message));
        page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))pageErrors.push(m.text());});
        for(const path of role==='public'?['/stages','/contact']:role==='Student'?['/dashboard/categories','/dashboard/analytics','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams']:['/admin/users','/admin/supervisors','/admin/premium-codes']){
         const tag=['wide',locale,width,scheme,role,path.replaceAll('/','_')].join('-');
         try{
          pageErrors.length=0;
          const response=await page.goto(base+'/'+locale+path,{waitUntil:'domcontentloaded',timeout:25000});
          assert(response?.ok(),'HTTP '+response?.status());
          if(path==='/stages'){
           for(const stage of publicStages)await page.getByRole('heading',{name:locale==='ar'?stage.NameAr:stage.NameEn,exact:true}).waitFor({timeout:15000});
          }else if(path==='/contact'){
           await page.locator('a[href="mailto:support@example.invalid"]').first().waitFor({timeout:15000});
          }else if(path==='/dashboard/categories'){
           await page.getByRole('link',{name:locale==='ar'?topic.NameAr:topic.NameEn,exact:true}).waitFor({timeout:15000});
           await page.locator('[data-topic-geometry="arithmetic"]').first().waitFor({state:'visible',timeout:15000});
          }else if(role==='Student'&&path==='/dashboard/achievements'){
           await page.locator('[data-achievement-gallery="full"]').waitFor({timeout:15000});
          }else if(role==='Student'&&path==='/dashboard/daily-challenge'){
           const mission=page.locator('[data-competition-studio="challenge"]');
           await mission.locator('[data-current="true"]').waitFor({timeout:15000});
           const steps=mission.locator('[data-current]');
           const first=await steps.first().boundingBox(),last=await steps.last().boundingBox();
           assert(locale==='ar'?first.x>last.x:first.x<last.x,'Wide challenge station order');
           assert.equal(await steps.count(),5);
          }else if(role==='Student'&&path==='/dashboard/exams'){
           await page.locator('[data-competition-studio="exams"] [data-student-grid-header]').waitFor({timeout:15000});
           const setup=page.locator('[data-exam-setup]');
           await setup.waitFor({timeout:15000});
           assert.equal(await page.locator('[data-expedition="exam"]').count(),0,'Only a started exam has a phase path');
           assert.equal(await setup.locator('[data-exam-options]').getAttribute('open'),null);
           await setup.screenshot({path:'mobile-browser-results/'+tag+'-exam-setup.png',animations:'disabled'});
          }else if(role==='Admin'){
           if(path==='/admin/users'){
            await page.locator('a[href="/'+locale+'/admin/users/101"]:visible').filter({hasText:'Fixture Premium Learner'}).waitFor({timeout:15000});
            assert.equal(await page.locator('[data-learner-card-list]').isVisible(),width<1280,'Learner cards must remain visible on tablet');
            assert.equal(await page.locator('[data-learner-table]').isVisible(),width>=1280,'Learner table reserved for wide desktop');
           }
           else if(path==='/admin/supervisors')await page.getByRole('heading',{name:'Fixture Content Supervisor',exact:true}).waitFor({timeout:15000});
           else await page.getByRole('checkbox',{name:(locale==='ar'?'تحديد ':'Select ')+'Fixture expired code',exact:true}).waitFor({timeout:15000});
          }else{
           const grade=page.locator('[data-current-grade-report]');
           await grade.waitFor({timeout:15000});
           assert.deepEqual(await grade.locator('[data-grade-metrics] strong').allTextContents(),['72.7%','70']);
           assert.equal(await grade.locator('[data-journey-solved]').innerText(),'7 / 142');
           assert.equal(await grade.locator('[data-journey-station]').count(),4);
           assert.equal(await grade.locator('table,time').count(),0);
           const fit=await grade.locator('[data-journey-station]').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1));
           assert(fit,'Station content must not overflow');
           await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
          }
          if(role==='Student'){
           const shell=page.locator('[data-student-workspace-content]');
           const header=shell.locator('[data-student-grid-header]');
           await header.waitFor({timeout:15000});
           assert.equal(await header.count(),1,'One wide page title');
           const frame=await header.evaluate(el=>{
             const shell=el.closest('[data-student-workspace-content]');
             const h=el.getBoundingClientRect(),s=shell.getBoundingClientRect();
             const probe=document.createElement('div');probe.style.paddingInline='var(--mw-student-page-padding)';shell.appendChild(probe);
             const padding=parseFloat(getComputedStyle(probe).paddingInlineStart);probe.remove();
             const grid=getComputedStyle(el,'::before');
             return {left:h.left-s.left,right:s.right-h.right,padding,grid:grid.backgroundImage,size:grid.backgroundSize,shellWidth:s.width};
           });
           const expected=frame.padding+Math.max(0,(frame.shellWidth-1480)/2);
           assert(Math.abs(frame.left-expected)<=2&&Math.abs(frame.right-expected)<=2,'Wide home frame '+path+' '+JSON.stringify(frame));
           assert(frame.grid.includes('linear-gradient')&&frame.size.includes('28px'),'Wide mathematical grid');
           assert.equal(await page.locator('footer').count(),0,'No marketing footer inside dashboard');
           if(width>=1024)assert(await page.locator('[data-student-sidebar]').isVisible(),'Desktop student sidebar');
          }
          await page.waitForTimeout(400);
          const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,dir:document.querySelector('[lang][dir]')?.getAttribute('dir')}));
          assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
          assert.equal(size.dir,locale==='ar'?'rtl':'ltr','Incorrect layout direction');
          assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark')),scheme==='dark','Incorrect theme');
          assert.equal(pageErrors.length,0,pageErrors.join('; '));
          await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
          console.log('PASS',tag);
         }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true}).catch(()=>{});}
        }
       }finally{await context.close();}
      }
     }
    }
   }
   // Direct old bookmarks must preserve the locale and student workspace.
   for(const locale of ['ar','en']){
    const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const tag='workspace-alias-'+locale;
     try{
      await page.goto(base+'/'+locale+'/daily-challenge',{waitUntil:'domcontentloaded'});
      await page.waitForURL(url=>url.origin===base&&url.pathname==='/'+locale+'/dashboard/daily-challenge',{timeout:15000});
      await page.locator('[data-student-workspace-content] [data-competition-studio="challenge"]').waitFor({timeout:15000});
      assert.equal(new URL(page.url()).pathname,'/'+locale+'/dashboard/daily-challenge');
      assert(await page.locator('[data-student-sidebar]').isVisible());
      assert.equal(await page.locator('footer').count(),0);
      const legacyUrl=base+'/'+locale+'/problems/1?trackId=1&categoryId=1';
      const response=await page.goto(legacyUrl,{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'Legacy problem final document responds successfully');
      // Server redirects may complete via streamed Next.js navigation.
      await page.waitForURL(url=>url.origin===base&&url.pathname==='/'+locale+'/dashboard/problems/1',{timeout:15000});
      await page.locator('[data-student-workspace-content] [data-problem-studio="student"]').waitFor({timeout:15000});
      const detail=new URL(page.url());
      assert.equal(detail.pathname,'/'+locale+'/dashboard/problems/1');
      assert.equal(detail.searchParams.get('trackId'),'1');
      assert.equal(detail.searchParams.get('categoryId'),'1');
      assert.equal(await page.locator('footer').count(),0);
      console.log('PASS',tag);
     }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true}).catch(()=>{});}
    }finally{await context.close();}
   }
   // Public redesign: actual app with isolated fixtures, not a mock screenshot.
   for(const [locale,scheme] of [['ar','light'],['ar','dark'],['en','light'],['en','dark']]){
    for(const width of [1440,1280,768,390,360,320]){
     const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1});
     const tag=['architecture',locale,scheme,width].join('-');
     try{
      await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      const page=await context.newPage();
      const pageErrors=[];
      // Trace the actual failing architecture viewport, not a later replay.
      if(locale==='en'&&width===360)await traceHydration(context,page,tag);
      page.on('pageerror',e=>pageErrors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))pageErrors.push(m.text());});
      const response=await page.goto(base+'/'+locale,{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const hero=page.locator('[data-architecture-hero]');
      await hero.locator('h1').waitFor();
      const nav=page.locator('header[data-architecture-nav]');
      await nav.waitFor({timeout:15000});
      const spacing=await hero.evaluate(el=>{const nav=document.querySelector('header[data-architecture-nav]');return {padding:parseFloat(getComputedStyle(el).paddingTop),gap:el.firstElementChild.getBoundingClientRect().top-nav.getBoundingClientRect().bottom};});
      assert(spacing.padding>=12&&spacing.padding<=24,'Compact hero top padding: '+JSON.stringify(spacing));
      assert(spacing.gap>=-1&&spacing.gap<=25,'Header-to-hero plate gap: '+JSON.stringify(spacing));
      console.log('Hero spacing',tag,JSON.stringify(spacing));
      const join=hero.locator('a.mw-button-secondary');
      const fill=hero.locator('a.mw-button-primary');
      const decorativeIcon=fill.locator('[data-hero-action-icon]');
      assert.equal(await decorativeIcon.count(),1);
      assert.equal(await decorativeIcon.getAttribute('tabindex'),null,'Decorative icon must not create another keyboard stop');
      assert.equal(await decorativeIcon.getAttribute('aria-hidden'),'true');
      assert.equal(await join.innerText(),locale==='ar'?'انضم لنا':'Join us','Marketing entry copy');
      assert((await join.getAttribute('href')).endsWith('/login'),'Guest auth route must remain unchanged');
      for(const action of [join,fill]){
        assert.equal(await action.evaluate(el=>getComputedStyle(el).borderRadius),'0px','Standard actions use architectural square edges');
        assert.equal(await action.evaluate(el=>getComputedStyle(el).animationName),'none','No perpetual button color cycling');
      }
      if(width===1440){
        const idle=await fill.evaluate(el=>getComputedStyle(el).backgroundPosition);
        await fill.hover();
        const active=await fill.evaluate(el=>getComputedStyle(el).backgroundPosition);
        assert.notEqual(active,idle,'Directional fill changes on hover even with reduced motion (static state)');
        await page.mouse.move(0,0);
        const wave=page.locator('header a.mw-button-wave:visible').first();
        await wave.waitFor();
        assert.equal(await wave.innerText(),locale==='ar'?'انضم لنا':'Join us','Header registration copy');
        assert((await wave.getAttribute('href')).endsWith('/register'),'Registration route retained');
        const signIn=page.locator('header a[href$="/login"]:visible').first();
        assert.match((await signIn.innerText()).trim(),locale==='ar'?/تسجيل\s+(?:ال)?دخول/:/sign\s*in|log\s*in/i,'Explicit sign-in in navigation');
        assert.equal(await wave.evaluate(el=>getComputedStyle(el).borderRadius),'0px','Square wave CTA');
        assert.match(await wave.evaluate(el=>getComputedStyle(el).backgroundImage),/image\/svg\+xml/,'Signature wave uses a local vector');
        const waveIdle=await wave.evaluate(el=>getComputedStyle(el).backgroundPosition);
        await wave.hover();
        assert.notEqual(await wave.evaluate(el=>getComputedStyle(el).backgroundPosition),waveIdle,'Wave moves on hover with no perpetual animation');
        await page.screenshot({path:'mobile-browser-results/'+tag+'-wave-hover.png',animations:'disabled'});
        await page.mouse.move(0,0);
      }
      const accent=hero.locator('h1 .sr-title-accent');
      await accent.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      if(locale==='en'){
        const word=await accent.evaluate(el=>{
          const range=document.createRange();range.selectNodeContents(el);
          const rects=Array.from(range.getClientRects()).filter(r=>r.width>0&&r.height>0);
          const heading=el.closest('h1').getBoundingClientRect();
          return {lines:rects.length,fits:rects.every(r=>r.left>=heading.left-1&&r.right<=heading.right+1),text:el.textContent};
        });
        assert.equal(word.text,'Mathematics');
        assert.equal(word.lines,1,'English highlighted word must not split across lines');
        assert(word.fits,'English highlighted word must fit its text column');
      }

      assert.equal(await accent.evaluate(el=>getComputedStyle(el).animationName),'none','Reduced motion must disable the title wave');
      assert.equal(await accent.evaluate(el=>getComputedStyle(el).backgroundClip),'text','Reduced motion must retain the gradient');
      if(width===1440){
        await page.emulateMedia({reducedMotion:'no-preference'});
        assert.equal(await accent.evaluate(el=>getComputedStyle(el).animationName),'mw-title-wave','Original brand title wave must remain active');
        await page.emulateMedia({reducedMotion:'reduce'});
      }
      const range=hero.locator('[data-architecture-rotation]');
      await range.waitFor();
      const mesh=hero.locator('[data-math-architecture-field] polygon');
      assert.equal(await mesh.count(),640,'Parametric surface must retain complete tessellation');
      const points=await mesh.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('points')));
      assert(points.every(value=>value && !/NaN|Infinity/.test(value) && value.split(' ').length===4),'Mesh coordinates must be finite quadrilaterals');
      const polygon=mesh.first();
      const old=await polygon.getAttribute('points');
      await range.focus();
      // Synthetic local fixture latency: starts just before the keyboard action,
      // includes automation overhead and two animation frames after the DOM change.
      // This is not field INP or production navigation timing.
      const started=await page.evaluate(()=>performance.now());
      await range.press('ArrowRight');
      await page.waitForFunction(old=>document.querySelector('[data-math-architecture-field] polygon')?.getAttribute('points')!==old,old);
      assert.equal(await range.inputValue(),'25','Keyboard rotation must update the projection');
      const sample=await page.evaluate(async(start)=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const nav=performance.getEntriesByType('navigation')[0];
        return {keyboardToTwoFramesMs:Math.round((performance.now()-start)*10)/10,domContentLoadedMs:nav?Math.round(nav.domContentLoadedEventEnd*10)/10:null};
      },started);
      assert(Number.isFinite(sample.keyboardToTwoFramesMs)&&sample.keyboardToTwoFramesMs>=0,'Invalid local interaction timing');
      performanceSamples.push({tag,meshFaces:640,reducedMotion:'reduce',...sample});
      await hero.locator('a[href="/'+locale+'/stages"]').waitFor({state:'visible'});
      const stages=page.locator('[data-architecture-stages]');
      await stages.locator('a').first().waitFor({timeout:15000});
      assert.equal(await stages.locator('a').count(),publicStages.length);
      await page.locator('[data-architecture-metrics]').getByText(new Intl.NumberFormat(locale).format(1600),{exact:true}).waitFor({timeout:15000});
      const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
      assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark')),scheme==='dark');
      assert.equal(pageErrors.length,0,pageErrors.join('; '));
      await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true,animations:'disabled'});
      if(width===1440||width===1280){
       await page.setViewportSize({width:width===1440?1366:1280,height:width===1440?768:720});
       await page.evaluate(()=>scrollTo(0,0));
       await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
       const bounds=await hero.locator('a.mw-hero-action').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,viewport:innerHeight};}));
       assert.equal(bounds.length,2);
       assert(bounds.every(b=>b.height>=44&&b.top>=0&&b.bottom<=b.viewport-16),'Hero actions should fit above the laptop fold: '+JSON.stringify(bounds));
       await page.screenshot({path:'mobile-browser-results/'+tag+'-laptop-fold.png',animations:'disabled'});
       await page.setViewportSize({width,height:900});
      }
      const snapshot=async locator=>locator.evaluateAll(nodes=>nodes.map(el=>{const h=el.querySelector('h3'),a=el.querySelector('[data-stage-explore]'),svg=a.querySelector('svg');const style=x=>{const s=getComputedStyle(x);return [s.color,s.fontSize,s.fontWeight,s.lineHeight,s.animationName];};return {markup:el.innerHTML,title:style(h),action:style(a),arrow:style(svg),display:getComputedStyle(el).display,padding:getComputedStyle(el).padding,gap:getComputedStyle(el).gap,widthShare:Math.round(1000*el.getBoundingClientRect().width/el.parentElement.getBoundingClientRect().width)/1000};}));
      const homeCards=await snapshot(page.locator('[data-public-stage-card]'));
      await page.goto(base+'/'+locale+'/stages',{waitUntil:'domcontentloaded'});
      await page.locator('[data-public-stage-card]').last().waitFor({timeout:15000});
      assert.deepEqual(await snapshot(page.locator('[data-public-stage-card]')),homeCards,'Home and stage page must use exactly the same cards and styles');
      assert.equal(pageErrors.length,0,pageErrors.join('; '));
      await page.screenshot({path:'mobile-browser-results/'+tag+'-stages-parity.png',fullPage:true,animations:'disabled'});
      console.log('PASS',tag);
     }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message)}
     finally{await context.close();}
    }
   }
   // Test the student atlas against nonzero isolated API fixtures.
   for(const [locale,scheme] of [['ar','light'],['ar','dark'],['en','light'],['en','dark']]){
    for(const width of [1440,1280,768,390,360,320]){
     const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1});
     const tag=['learning-atlas',locale,scheme,width].join('-');
     try{
      await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      await context.addCookies([{name:'token',value:token('Student'),url:base}]);
      const page=await context.newPage();
      const pageErrors=[];
      page.on('pageerror',e=>pageErrors.push(e.message));
      await page.route(url=>url.pathname==='/api/users/journey',async route=>{
       const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
       if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
       return route.fulfill({status:200,headers,json:{Success:true,Data:{StageId:1,TrackId:1,NameAr:'الابتدائية',NameEn:'Primary',StageNameAr:'الابتدائية',StageNameEn:'Primary',Categories:[],SolvedProblems:6,TotalProblems:20,TotalPoints:60,AttemptedProblems:8,CompletionPercent:30,LearningSessionsEnabled:false}}});
      });
      const resumeRequests=[];
      page.on('request',req=>{if(/\/api\/users\/learning-tracks\/continue$/.test(new URL(req.url()).pathname))resumeRequests.push(req.url());});
      const response=await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const atlas=page.locator('[data-learning-atlas]');
      await atlas.waitFor({timeout:15000});
      const dashboardTitle=atlas.locator('[data-student-grid-header="home"] h1');
      assert.equal(await dashboardTitle.textContent(),locale==='ar'?'الرئيسية':'Dashboard');
      assert.equal(await dashboardTitle.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
      assert.equal(await dashboardTitle.evaluate(el=>getComputedStyle(el).animationName),'none');
      const progress=atlas.getByRole('progressbar',{name:locale==='ar'?'إنجاز المرحلة':'Stage completion',exact:true});
      await progress.waitFor();
      assert.equal(await progress.getAttribute('aria-valuenow'),'30');
      await progress.getByText('30%',{exact:true}).waitFor();
      const metricBand=atlas.locator('[data-atlas-metrics]');
      await metricBand.getByText(locale==='ar'?'6 من 20':'6 of 20',{exact:true}).waitFor();
      await metricBand.getByText('60',{exact:true}).waitFor();
      await metricBand.getByText('8',{exact:true}).waitFor();
      assert.equal(await metricBand.locator(':scope > div').count(),3);
      assert.equal(await metricBand.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(33, 24, 50)','Quiet solid violet metric band');
      assert.equal(await metricBand.evaluate(el=>getComputedStyle(el).borderTopWidth),'2px','Thin architectural accent');
      assert((await metricBand.evaluate(el=>getComputedStyle(el).borderImageSource)).includes('linear-gradient'),'Brand gradient confined to the accent rule');
      assert.equal(await metricBand.locator('strong').nth(1).evaluate(el=>getComputedStyle(el).color),'rgb(255, 228, 154)','Gold reward accent retained');
      if(width<=420){
        const cells=await metricBand.locator(':scope > div').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width};}));
        assert(cells.every((cell,i)=>i===0||Math.abs(cell.left-cells[0].left)<=1&&Math.abs(cell.width-cells[0].width)<=1&&cell.top>=cells[i-1].bottom-1),'Narrow metric ledger must stack without overlap');
      }
      assert(await metricBand.evaluate(el=>Array.from(el.children).every(cell=>cell.scrollWidth<=cell.clientWidth+1)),'Metric ribbon contains overflowing values');
      const continuation=atlas.locator('[data-atlas-continue]');
      const expectedContinuation='/'+locale+'/dashboard/analytics';
      await page.waitForFunction(href=>document.querySelector('[data-atlas-continue]')?.getAttribute('href')===href,expectedContinuation,{timeout:15000});
      assert.equal(await continuation.getAttribute('href'),expectedContinuation,'Home continuation opens the canonical journey');
      assert.equal(resumeRequests.length,0,'Home must not fetch a next problem it no longer displays');
      assert.equal(await atlas.locator('[data-atlas-continue]').evaluate(el=>getComputedStyle(el).borderRadius),'0px','Learning continuation uses canonical square geometry');

      // A document overflow check alone misses local text/CTA collisions.
      const actions=atlas.locator('[data-atlas-action]');
      await actions.nth(1).waitFor({timeout:15000});
      assert.equal(await actions.count(),2);
      for(const row of await actions.all()){
       const boxes=await row.evaluate(el=>{
        const copy=el.firstElementChild,cta=el.querySelector('[data-atlas-action-label]');
        const bounds=node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
        return {row:bounds(el),copy:bounds(copy),cta:bounds(cta),textFits:copy.scrollWidth<=copy.clientWidth+1};
       });
       const {row:outer,copy,cta,textFits}=boxes;
       const overlap=Math.min(copy.right,cta.right)>Math.max(copy.left,cta.left)+1 && Math.min(copy.bottom,cta.bottom)>Math.max(copy.top,cta.top)+1;
       assert(!overlap && textFits,'Action text or CTA collision: '+JSON.stringify(boxes));
       assert(cta.height>=44 && cta.left>=outer.left-1 && cta.right<=outer.right+1,'CTA target or bounds: '+JSON.stringify(boxes));
       if(width<640)assert(cta.top>=copy.bottom-1,'Narrow action must stack: '+JSON.stringify(boxes));
      }
      const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      assert(size.scroll<=size.width+2,'Horizontal overflow '+JSON.stringify(size));
      assert.equal(pageErrors.length,0,pageErrors.join('; '));
      await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true,animations:'disabled'});
      // Navigation uses the same grouped component on desktop and in the mobile menu.
      const desktop=width>=1024;
      const sidebar=page.locator('[data-student-sidebar]');
      const menu=page.locator('button[aria-controls="mathworld-mobile-menu"]');
      if(!desktop)await menu.click();
      const nav=(desktop?sidebar:page.locator('#mathworld-mobile-menu')).locator('[data-student-navigation]');
      await nav.waitFor({timeout:15000});
      assert.equal(await nav.locator('section').count(),3);
      assert.equal(await nav.locator('a,button').count(),12);
      const current=nav.locator('[aria-current="page"]');
      assert.equal(await current.count(),1);
      assert.equal(await current.getAttribute('href'),'/'+locale+'/dashboard');
      await page.screenshot({path:'mobile-browser-results/'+tag+'-navigation.png',animations:'disabled'});
      if(desktop){
       const collapse=sidebar.locator('button[aria-expanded]').first();
       await collapse.click();
       assert.equal(await collapse.getAttribute('aria-expanded'),'false');
       assert.equal(await current.getAttribute('aria-label'),locale==='ar'?'الرئيسية':'Home');
       assert.equal(await nav.locator('a,button').count(),12);
       await collapse.click();
       assert.equal(await collapse.getAttribute('aria-expanded'),'true');
      }else{
       await menu.click();
       assert.equal(await menu.getAttribute('aria-expanded'),'false');
      }
      console.log('PASS',tag);
     }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message)}
     finally{await context.close();}
    }
   }
   // Reject successful HTTP responses containing an unauthorized or contradictory grade scope.
   for(const [label,override] of [
    ['wrong-track',{TrackId:2}],
    ['wrong-stage',{StageId:2}],
    ['contradictory-isolation',{TrackPracticeIsolationEnabled:true}],
   ]){
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:'light'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const incidents=[];
     page.on('pageerror',e=>incidents.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
     let reportGets=0;
     await page.route(url=>url.pathname==='/api/users/current-grade-report',async route=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS'};
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      assert.equal(route.request().method(),'GET');
      assert.equal(new URL(route.request().url()).searchParams.get('allowSharedPractice'),'true');
      assert.equal(new URL(route.request().url()).searchParams.get('includeRecent'),'false');
      reportGets++;
      const report=fixture({url:'/api/users/current-grade-report',headers:{authorization:'Bearer '+token('Student')}});
      return route.fulfill({status:200,headers,json:{Success:true,Data:{...report,...override}}});
     });
     await page.goto(base+'/en/dashboard/analytics',{waitUntil:'domcontentloaded'});
     await page.getByText('Could not load your journey. Your progress is saved.',{exact:true}).waitFor({timeout:15000});
     assert(reportGets>0,'Scope test must exercise the actual report request');
     assert.equal(await page.locator('[data-current-grade-report],[data-report-export-actions]').count(),0,'Rejected grade scope must not expose report or exports');
     assert.deepEqual(incidents,[],'Unexpected browser error');
     console.log('PASS report scope rejection',label);
    }catch(e){errors.push('report scope '+label+': '+e.message);console.error('FAIL report scope',label,e.message);}
    finally{await context.close();}
   }
   // SX01: hold selection data, assert the actual destination header before and after.
   for(const [locale,scheme] of [['ar','light'],['en','dark']]){
    const context=await browser.newContext({viewport:{width:768,height:900},colorScheme:scheme,reducedMotion:'reduce'});
    const tag='sx01-topics-title-'+locale;
    let releaseSelection;
    const selectionGate=new Promise(resolve=>{releaseSelection=resolve;});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     await page.route(url=>url.pathname==='/api/users/learning-track',async route=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      await selectionGate;
      return route.fulfill({status:200,headers,json:{Success:true,Data:{Enabled:true,StageId:1,TrackId:1,Track:track}}});
     });
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     // Read text and computed style atomically from a connected visible node.
     // A detached element can return an empty computed style during hydration.
     // Never wait for the expected color/text: assert the first valid snapshot.
     async function readHeading(selector){
      const handle=await page.waitForFunction(selector=>{
       const el=document.querySelector(selector);
       if(!el||!el.isConnected||!el.getClientRects().length)return false;
       return {text:el.innerText,color:getComputedStyle(el).color};
      },selector,{timeout:15000});
      try{return await handle.jsonValue();}finally{await handle.dispose();}
     }
     const pendingSelector='main[aria-busy="true"] [data-student-grid-header="topics"] h1';
     const expected=locale==='ar'?'الفئات':'Topics';
     assert.deepEqual(await readHeading(pendingSelector),{text:expected,color:'rgb(255, 255, 255)'},'Loading heading must already be canonical');
     await page.screenshot({path:'mobile-browser-results/'+tag+'-pending.png',animations:'disabled'});
     releaseSelection();
     const readySelector='[data-topic-atlas] [data-student-grid-header="topics"] h1';
     const ready=page.locator(readySelector);
     assert.deepEqual(await readHeading(readySelector),{text:expected,color:'rgb(255, 255, 255)'},'Loaded heading must remain canonical');
     assert.equal(await page.locator('main h1').count(),1);
     await page.screenshot({path:'mobile-browser-results/'+tag+'-ready.png',animations:'disabled'});
     // Real client navigation, then browser history. Observe the committed
     // destination's first heading, not the outgoing view before it unmounts.
     const topicTitle=locale==='ar'?topic.NameAr:topic.NameEn;
     await page.evaluate(()=>{
      window.__sxTitleFrames=[];
      let previous='';
      function sample(){
       const root=document.querySelector('[data-topic-practice],[data-topic-atlas]');
       if(root){
        const record={route:root.hasAttribute('data-topic-practice')?'practice':'topics',
          headings:Array.from(root.querySelectorAll('h1'),h=>({text:h.textContent.trim(),canonical:h.closest('[data-student-grid-header="topics"]')!==null,color:getComputedStyle(h).color}))};
        const encoded=JSON.stringify(record);
        if(encoded!==previous){window.__sxTitleFrames.push(record);previous=encoded;}
       }
       requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
     });
     const practiceHeading=page.locator('[data-topic-practice] [data-student-grid-header="topics"] h1');
     await page.getByRole('link',{name:topicTitle,exact:true}).click();
     await page.waitForURL('**/dashboard/categories/1/1');
     await practiceHeading.waitFor({timeout:15000});
     assert.equal(await practiceHeading.innerText(),topicTitle);
     await page.locator('[data-topic-practice] input[type="search"]').waitFor({timeout:15000});
     assert.equal(await page.locator('[data-topic-learning-guide]').count(),0);
     await page.waitForFunction(()=>window.__sxTitleFrames.some(f=>f.route==='practice'&&f.headings.length>0));
     await page.goBack({waitUntil:'domcontentloaded'});
     await ready.waitFor({timeout:15000});
     assert.deepEqual(await readHeading(readySelector),{text:expected,color:'rgb(255, 255, 255)'},'Back navigation must restore the canonical heading');
     // Observe the intermediate route before forwarding; otherwise two equal
     // practice snapshots could be deduplicated without a recorded back frame.
     await page.waitForFunction(()=>{
      const frames=window.__sxTitleFrames;
      const firstPractice=frames.findIndex(f=>f.route==='practice'&&f.headings.length>0);
      return firstPractice>=0&&frames.slice(firstPractice+1).some(f=>f.route==='topics'&&f.headings.length>0);
     });
     await page.goForward({waitUntil:'domcontentloaded'});
     await practiceHeading.waitFor({timeout:15000});
     assert.equal(await practiceHeading.innerText(),topicTitle);
     await page.waitForFunction(()=>window.__sxTitleFrames.filter(f=>f.route==='practice'&&f.headings.length>0).length>=2);
     const frames=await page.evaluate(()=>window.__sxTitleFrames);
     for(const frame of frames){
      if(frame.headings.length===0)continue; // metadata is not yet resolved
      assert.equal(frame.headings.length,1,'Exactly one heading in each committed destination');
      const heading=frame.headings[0];
      assert.equal(heading.text,frame.route==='practice'?topicTitle:expected,'No inherited stage or previous title');
      assert.equal(heading.canonical,true,'No legacy title styling');
      assert.equal(heading.color,'rgb(255, 255, 255)');
     }
     fs.writeFileSync('mobile-browser-results/'+tag+'-navigation.json',JSON.stringify(frames,null,2));
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{releaseSelection();await context.close();}
   }
   // SX01: exercise the actual persistent sidebar, not independent page loads.
   // The only allowed outgoing heading is the exact source snapshot until
   // the first destination frame commits. After that no source/legacy title.
   for(const [locale,scheme] of [['ar','light'],['en','dark']]){
    const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:scheme,reducedMotion:'reduce'});
    const tag='sx01-sidebar-navigation-'+locale;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const routes=[
      ['/dashboard','home','الرئيسية','Dashboard'],
      ['/dashboard/categories','topics','الفئات','Topics'],
      ['/dashboard/analytics','journey','رحلتي التعليمية','My Learning Journey'],
      ['/dashboard/daily-challenge','challenge','تحدي اليوم','Daily challenge'],
      ['/dashboard/exams','exam','الامتحانات المخصصة','Custom exams'],
     ].map(([path,tone,ar,en])=>({href:'/'+locale+path,tone,title:locale==='ar'?ar:en}));
     await page.goto(base+routes[0].href,{waitUntil:'domcontentloaded'});
     const headerSelector='[data-student-workspace-content] [data-student-grid-header] h1';
     await page.locator('[data-learning-atlas] [data-student-grid-header="home"] h1').waitFor({timeout:15000});
     const expectedFrame=route=>[{tone:route.tone,title:route.title,color:'rgb(255, 255, 255)'}];
     const evidence=[];
     let source=routes[0];
     for(const target of [...routes.slice(1),routes[0]]){
      await page.evaluate(()=>{
       if(window.__sxSidebarRaf)cancelAnimationFrame(window.__sxSidebarRaf);
       window.__sxSidebarFrames=[];
       let previous='';
       function sample(){
        const headings=Array.from(document.querySelectorAll('[data-student-workspace-content] h1'))
         .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
         .map(el=>({tone:el.closest('[data-student-grid-header]')?.getAttribute('data-student-grid-header')??null,
          title:el.textContent.trim(),color:getComputedStyle(el).color}));
        const record={path:location.pathname,headings};
        const encoded=JSON.stringify(record);
        if(encoded!==previous){window.__sxSidebarFrames.push(record);previous=encoded;}
        window.__sxSidebarRaf=requestAnimationFrame(sample);
       }
       sample();
      });
      const link=page.locator('[data-student-sidebar] [data-student-navigation] a[href="'+target.href+'"]');
      await link.waitFor({timeout:15000});
      await link.click();
      await page.waitForURL(url=>url.pathname===target.href,{timeout:15000});
      await page.locator('[data-student-workspace-content] [data-student-grid-header="'+target.tone+'"] h1').waitFor({timeout:15000});
      await page.waitForFunction(tone=>window.__sxSidebarFrames.some(f=>f.headings.some(h=>h.tone===tone)),target.tone,{timeout:15000});
      const frames=await page.evaluate(()=>{
       cancelAnimationFrame(window.__sxSidebarRaf);
       return window.__sxSidebarFrames;
      });
      evidence.push({source:source.href,target:target.href,frames});
      // Preserve diagnostic evidence even if the following assertions fail.
      fs.writeFileSync('mobile-browser-results/'+tag+'.json',JSON.stringify(evidence,null,2));
      let committed=false;
      for(const frame of frames){
       if(!frame.headings.length)continue;
       if(!committed&&JSON.stringify(frame.headings)===JSON.stringify(expectedFrame(source)))continue;
       committed=true;
       assert.deepEqual(frame.headings,expectedFrame(target),'Unexpected visible heading during '+source.href+' -> '+target.href+' at '+frame.path);
      }
      assert(committed,'Must observe a committed destination frame');
      assert.equal(await page.locator(headerSelector).count(),1);
      source=target;
     }
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // Exercise the actual stage loader, shared skills popover and register CTA.
   // Delay the isolated local catalog response until loader assertions finish.
   for(const [locale,width,scheme,reducedMotion] of [
    ['ar',320,'light','reduce'],['en',360,'dark','no-preference'],
    ['ar',768,'dark','no-preference'],['en',1440,'light','reduce']
   ]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion});
    const tag=['stage-interactions',locale,width,scheme,reducedMotion].join('-');
    let releaseCatalog;
    const catalogGate=new Promise(resolve=>{releaseCatalog=resolve;});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     const page=await context.newPage();
     const incidents=[];
     page.on('pageerror',e=>incidents.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS'};
     await page.route(url=>url.pathname==='/api/stages/1/tracks',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      await catalogGate;
      return route.fulfill({status:200,headers,json:{Success:true,Data:{Enabled:false,Items:[]}}});
     });
     await page.route(url=>url.pathname==='/api/stages/1/free-categories',route=>route.fulfill({status:200,headers,json:{Success:true,Data:{StageId:1,FreeCategoryIds:[1],FreeCategoryCount:1,Categories:[topic]}}}));
     await page.route(url=>url.pathname==='/api/curriculum/stages/1/skills',route=>route.fulfill({status:200,headers,json:{Success:true,Data:[{StableKey:'fixture-skill',CategoryId:1,DomainKey:'number',NameAr:'مهارة حسابية تجريبية',NameEn:'Fixture arithmetic skill',DescriptionAr:'وصف تجريبي',DescriptionEn:'Fixture description'}]}}));
     await page.goto(base+'/'+locale+'/stages/1',{waitUntil:'domcontentloaded'});
     // The route-level fallback may coexist briefly with the held catalog loader.
     // Select the actual tab loading status, not an arbitrary geometric glyph.
     const loadingStatus=page.getByRole('status',{name:locale==='ar'?'جارٍ تحميل القسم…':'Loading section…',exact:true});
     const loader=loadingStatus.locator('[data-geometric-loader]');
     await loader.waitFor({timeout:15000});
     assert.equal(await loadingStatus.getAttribute('aria-busy'),'true');
     assert.equal(await loadingStatus.locator('img').count(),0,'Loader must not use a brand image');
     assert.equal(await loader.getAttribute('aria-hidden'),'true');
     const motion=await loader.locator('.mw-loader-orbit').evaluate(el=>getComputedStyle(el).animationName);
     assert.equal(motion,reducedMotion==='reduce'?'none':'mw-geometric-orbit');
     await page.screenshot({path:'mobile-browser-results/'+tag+'-loader.png',animations:'disabled'});
     releaseCatalog();
     await page.locator('[data-public-topic-card]').waitFor({timeout:15000});
     await loader.waitFor({state:'hidden'});
     // Use actual browser-resolved colors (including color-mix and alpha backgrounds).
     const contrast=await page.locator('[data-public-topic-card]').evaluate(card=>{
      const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      const rgba=(value,base)=>{ctx.clearRect(0,0,1,1);if(base){ctx.fillStyle=base;ctx.fillRect(0,0,1,1);}ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);};
      const lum=rgb=>rgb.reduce((sum,v,i)=>{const x=v/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
      const surface=getComputedStyle(card).backgroundColor;
      const elements=[card.querySelector('h3'),card.querySelector('span.font-extrabold'),card.querySelector('button')];
      return elements.map(el=>{const st=getComputedStyle(el);const bg=rgba(st.backgroundColor,surface);const fg=rgba(st.color,'rgb('+bg.join(',')+')');const levels=[lum(bg),lum(fg)].sort((a,b)=>a-b);return (levels[1]+.05)/(levels[0]+.05);});
     });
     assert(contrast.every(ratio=>ratio>=4.5),'Legacy stage text contrast below 4.5:1: '+JSON.stringify(contrast));
     console.log('Stage text contrast',tag,JSON.stringify(contrast.map(ratio=>Number(ratio.toFixed(3)))));
     const join=page.locator('[data-stage-join]');
     assert.equal(await join.innerText(),locale==='ar'?'انضم لنا':'Join us');
     assert.equal(await join.getAttribute('href'),'/'+locale+'/register');
     assert.equal(await join.evaluate(el=>getComputedStyle(el).borderRadius),'0px');
     await join.scrollIntoViewIfNeeded();
     await page.screenshot({path:'mobile-browser-results/'+tag+'-cta.png',animations:'disabled'});
     const trigger=page.getByRole('button',{name:locale==='ar'?'عرض المهارات':'View skills',exact:true});
     await trigger.focus();
     await page.keyboard.press('Enter');
     const pop=page.locator('[data-skills-popover]');
     await pop.waitFor({timeout:10000});
     await pop.getByText(locale==='ar'?'مهارة حسابية تجريبية':'Fixture arithmetic skill',{exact:true}).waitFor();
     assert.equal(await pop.getAttribute('dir'),locale==='ar'?'rtl':'ltr');
     const style=await pop.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {radius:s.borderRadius,shadow:s.boxShadow,animation:s.animationName,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight};});
     assert.equal(style.radius,'0px');
     assert.equal(style.shadow,'none');
     if(reducedMotion==='reduce')assert.equal(style.animation,'none');
     assert(style.left>=-1&&style.right<=style.width+1&&style.top>=-1&&style.bottom<=style.height+1,'Skills popover must stay within viewport');
     await page.screenshot({path:'mobile-browser-results/'+tag+'-skills.png',animations:'disabled'});
     await page.keyboard.press('Escape');
     await pop.waitFor({state:'hidden'});
     assert(await trigger.evaluate(el=>document.activeElement===el),'Escape must restore focus to the skills trigger');
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
     assert.deepEqual(incidents,[]);
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{releaseCatalog();await context.close();}
   }
   // Test actual browser download and scope parameters with deterministic local
   // transport payloads. The fixtures test the frontend, not backend document generation.
   for(const locale of ['ar','en']){
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:locale==='ar'?'dark':'light',acceptDownloads:true});
    const tag='grade-export-'+locale;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const incidents=[],requests=[];
     page.on('pageerror',e=>incidents.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
     // Deliberately synthetic byte payloads; validate delivery and signature checks only.
     const pdf=Buffer.from('%PDF-1.4\n'+ '% local transport fixture\n'.repeat(12)+'%%EOF\n');
     const xlsx=Buffer.concat([Buffer.from([0x50,0x4b,0x03,0x04]),Buffer.from('local spreadsheet transport fixture '.repeat(12))]);
     let invalid=false;
     await page.route(url=>/^\/api\/users\/current-grade-report\/export\.(pdf|xlsx)$/.test(url.pathname),async route=>{
      const req=route.request(),u=new URL(req.url());
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      const format=u.pathname.endsWith('.pdf')?'pdf':'xlsx';
      requests.push({format,method:req.method(),lang:u.searchParams.get('lang'),stageId:u.searchParams.get('stageId'),trackId:u.searchParams.get('trackId'),shared:u.searchParams.get('allowSharedPractice'),authorized:Boolean(req.headers().authorization)});
      return route.fulfill({status:200,headers,contentType:format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',body:invalid?Buffer.alloc(256,65):format==='pdf'?pdf:xlsx});
     });
     await page.goto(base+'/'+locale+'/dashboard/analytics',{waitUntil:'domcontentloaded'});
     const grade=page.locator('[data-current-grade-report]');
     await grade.waitFor({timeout:15000});
     const actions=page.locator('[data-report-export-actions]');
     assert.equal(await actions.count(),1,'One export trigger');
     await actions.click();
     assert.equal(await page.locator('[data-export-format]').count(),3,'Preserve Excel, PDF and print controls in dialog');
     assert.equal(requests.length,0,'Opening export modal must not request files');
     await page.keyboard.press('Escape');
     await page.getByRole('dialog').waitFor({state:'hidden'});
     for(const [format,label,bytes] of [['xlsx',locale==='ar'?'تحميل Excel':'Download Excel',xlsx],['pdf',locale==='ar'?'تحميل PDF':'Download PDF',pdf]]){
      await actions.click();
      const button=page.locator('[data-export-format="'+(format==='xlsx'?'excel':'pdf')+'"]');
      const delivered=page.waitForEvent('download',{timeout:15000});
      await button.click();
      const download=await delivered;
      assert.equal(download.suggestedFilename(),'mathsuper-grade-1-'+locale+'.'+format);
      assert.equal(await download.failure(),null);
      assert.deepEqual(fs.readFileSync(await download.path()),bytes,'Browser download must preserve exact fixture bytes');
      await page.getByRole('dialog').waitFor({state:'hidden',timeout:10000});
     }
     assert.deepEqual(requests,['xlsx','pdf'].map(format=>({format,method:'GET',lang:locale,stageId:'1',trackId:'1',shared:'true',authorized:true})));
     assert.equal(await page.locator('[data-analytics-studio]').getAttribute('dir'),locale==='ar'?'rtl':'ltr');
     assert.deepEqual(await grade.locator('[data-grade-metrics] strong').allTextContents(),['72.7%','70']);
     // Wrong signature despite HTTP 200 and a matching MIME type must fail closed.
     invalid=true;
     let unexpectedDownloads=0;
     page.on('download',()=>unexpectedDownloads++);
     await actions.click();
     await page.locator('[data-export-format="pdf"]').click();
     await page.getByRole('heading',{name:locale==='ar'?'تعذّر تجهيز الملف':'Could not prepare file',exact:true}).waitFor({timeout:15000});
     assert.equal(unexpectedDownloads,0,'Invalid report must never download');
     await page.screenshot({path:'mobile-browser-results/'+tag+'-invalid.png',animations:'disabled'});
     await page.keyboard.press('Escape');
     await page.getByRole('dialog').waitFor({state:'hidden'});
     assert.deepEqual(incidents,[]);
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // Same browser context, distinct local session credentials, grade selection
   // and API responses. Reload deliberately exercises session restoration,
   // not a simulated production login or an in-memory Redux mutation.
   {
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:'light'});
    const tag='grade-account-transition';
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     const accountToken=id=>['eyJhbGciOiJub25lIn0',Buffer.from(JSON.stringify({role:'Student',tier:'Premium',sub:String(id),exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'fixture'].join('.');
     const first=accountToken(1),second=accountToken(2);
     let changedGrade=false,reportRequests=[];
     const page=await context.newPage();
     const incidents=[];
     page.on('pageerror',e=>incidents.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
     await page.route(url=>['/api/users/profile','/api/users/journey','/api/users/current-grade-report','/api/users/learning-track'].includes(url.pathname),async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      const auth=req.headers().authorization;
      if(auth!=='Bearer '+first&&auth!=='Bearer '+second)return route.fulfill({status:403,headers});
      const id=auth==='Bearer '+first?1:2;
      const trackId=id===2&&changedGrade?2:1;
      const selected={...track,Id:trackId,NameAr:trackId===2?'الصف الثاني':track.NameAr,NameEn:trackId===2?'Grade two':track.NameEn};
      let data=fixture({url:req.url(),headers:{authorization:auth}});
      if(path.endsWith('/profile'))data={...data,Id:id,FullName:'Fixture Student '+id,Email:'student-'+id+'@example.invalid'};
      if(path.endsWith('/journey'))data={...data,TrackId:trackId};
      if(path.endsWith('/learning-track'))data={...data,TrackId:trackId,Track:selected};
      if(path.endsWith('/current-grade-report')){
       reportRequests.push({id,trackId});
       if(id===2){
        const count=trackId===2?30:20;
        data={...data,TrackId:trackId,Track:{Id:trackId,NameAr:selected.NameAr,NameEn:selected.NameEn},ProblemsCount:count,Solved:0,CompletionPercent:0,Attempts:0,AccuracyPercent:null,Points:0,Categories:[],RecentAttempts:[]};
       }
      }
      return route.fulfill({status:200,headers,json:{Success:true,Data:data}});
     });
     await context.addCookies([{name:'token',value:first,url:base}]);
     await page.goto(base+'/en/dashboard/analytics',{waitUntil:'domcontentloaded'});
     const grade=page.locator('[data-current-grade-report]'),metrics=grade.locator('[data-grade-metrics] strong');
     await grade.waitFor({timeout:15000});
     assert.deepEqual(await metrics.allTextContents(),['72.7%','70']);
     assert.equal(await grade.locator('[data-journey-solved]').innerText(),'7 / 142');
     await context.addCookies([{name:'token',value:second,url:base}]);
     await page.reload({waitUntil:'domcontentloaded'});
     await grade.waitFor({timeout:15000});
     assert.deepEqual(await metrics.allTextContents(),['—','0'],'Second account must not inherit first account report');
     assert.equal(await grade.locator('[data-journey-solved]').innerText(),'0 / 20');
     assert.equal(await grade.locator('time').count(),0);
     changedGrade=true;
     await page.reload({waitUntil:'domcontentloaded'});
     await grade.waitFor({timeout:15000});
     assert.deepEqual(await metrics.allTextContents(),['—','0'],'New grade must not inherit prior grade report');
     assert.equal(await grade.locator('[data-journey-solved]').innerText(),'0 / 30');
     assert(reportRequests.some(r=>r.id===1&&r.trackId===1)&&reportRequests.some(r=>r.id===2&&r.trackId===1)&&reportRequests.some(r=>r.id===2&&r.trackId===2),'All three report scopes must be requested');
     assert.deepEqual(incidents,[]);
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // Exercise real success handlers with isolated response fixtures and an
   // instrumented audio API. This checks gating/scheduling, not audible output.
   for(const [kind,locale,scheme,reducedMotion,enabled,success] of [
    ['answer','ar','dark','no-preference',true,true],
    ['answer','en','light','no-preference',true,false],
    ['answer','en','light','reduce',false,true],
    ['premium','en','dark','no-preference',true,true],
    ['premium','ar','light','reduce',false,true],
    ['premium','ar','dark','no-preference',true,false],
   ]){
    const tag=['celebration',kind,locale,scheme,reducedMotion,enabled?'sound':'silent',success?'success':'failure'].join('-');
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:scheme,reducedMotion});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     const authToken=token('Student',kind==='premium'?'Free':'Premium');
     await context.addCookies([{name:'token',value:authToken,url:base}]);
     await context.addInitScript(()=>{
      window.__celebrationAudio={contexts:0,starts:[],closed:0};
      class FixtureAudioContext{
       constructor(){this.state='suspended';this.currentTime=0;this.destination={};window.__celebrationAudio.contexts++;}
       resume(){this.state='running';return Promise.resolve();}
       close(){this.state='closed';window.__celebrationAudio.closed++;return Promise.resolve();}
       createOscillator(){const oscillator={frequency:{value:0},connect(){},start(){window.__celebrationAudio.starts.push(oscillator.frequency.value);},stop(){}};return oscillator;}
       createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
      }
      Object.defineProperty(window,'AudioContext',{value:FixtureAudioContext,configurable:true});
     });
     const page=await context.newPage(),incidents=[];
     page.on('pageerror',e=>incidents.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
     let confirmed=false,posts=0;
     const profileTiers=[];
     const visualFixture=scope=>({ProblemId:1,Scope:scope,Locale:locale,AltText:'Synthetic '+scope+' '+locale,Width:80,Height:40,PngBase64:scope==='question'?'iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAIAAADmAupWAAAAS0lEQVR4nO3PAQkAIBDAQOMYzMQmMoawP1iA3drnjmp9PwAGBgYGBgYeE3A94HrA9YDrAdcDrgdcD7gecD3gesD1gOsB1wOuB1zvAb/JGAB1wBwIAAAAAElFTkSuQmCC':'iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAIAAADmAupWAAAAS0lEQVR4nO3PAQkAIBDAQOMYzOzmMIawP1iA3bpnj2p9PwAGBgYGBgYeE3A94HrA9YDrAdcDrgdcD7gecD3gesD1gOsB1wOuB1zvAXCzEg84hhGXAAAAAElFTkSuQmCC'});
     if(kind==='answer'){
      await page.route(url=>url.pathname==='/api/problems/1'||url.pathname==='/api/problems/submit',async route=>{
       const req=route.request();
       if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
       if(req.method()==='POST'){
        const body=req.postDataJSON();posts++;
        assert.equal(body.ProblemId,1);
        assert.equal(body.SelectedOptionId,10);
        assert.equal((await page.evaluate(()=>window.__celebrationAudio.starts)).length,0,'No sound before server confirmation');
        confirmed=true;
        return route.fulfill({status:200,headers,json:{Success:true,Data:{SolutionVisual:visualFixture('solution'),IsCorrect:success,IsSolved:success,SelectedOptionId:10,CorrectOptionId:success?10:null,PointsEarned:success?10:0,DetailedSolution:success?'$1+1=2$':null,AttemptId:1,AttemptNumber:1,IsOfficialAttempt:true,FirstAttemptCorrect:success,AttemptTimeSeconds:2,TotalAttempts:1,CanRetry:!success,MasteryStatus:success?'Mastered':'NeedsReview',IsInErrorNotebook:!success}}});
       }
       const data=fixture({url:req.url(),headers:req.headers()});
       return route.fulfill({status:200,headers,json:{Success:true,Data:{...data,HasDiagram:false,QuestionVisual:visualFixture('question'),SolutionVisual:confirmed&&success?visualFixture('solution'):null,IsSolved:confirmed&&success,HasAttempted:confirmed,WasCorrect:confirmed?success:null,SelectedOptionId:confirmed?10:null,CorrectOptionId:confirmed&&success?10:null,DetailedSolution:confirmed&&success?'$1+1=2$':null,AttemptCount:confirmed?1:0,CanRetry:confirmed&&!success,IsInErrorNotebook:confirmed&&!success,MasteryStatus:confirmed&&success?'Mastered':'NeedsReview'}}});
      });
      await page.goto(base+'/'+locale+'/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
      await page.locator('[data-answer-submit]').waitFor({timeout:15000});
      const qimg=page.getByAltText('Synthetic question '+locale,{exact:true});
      await qimg.waitFor({state:'visible',timeout:10000});
      await page.waitForFunction(alt=>Array.from(document.images).some(i=>i.alt===alt&&i.complete&&i.naturalWidth===80),'Synthetic question '+locale);
      assert.equal(await page.getByAltText('Synthetic solution '+locale,{exact:true}).count(),0,'No solution image before answer');
     }else{
      await page.route(url=>url.pathname==='/api/users/profile'||url.pathname==='/api/users/premium-codes/redeem',async route=>{
       const req=route.request();
       if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
       if(req.method()==='POST'){
        posts++;
        assert.equal(req.postDataJSON().Code,'FIXTURE-ONLY');
        assert.equal((await page.evaluate(()=>window.__celebrationAudio.starts)).length,0);
        confirmed=success;
        return route.fulfill({status:success?200:400,headers,json:success?{Success:true,Data:{}}:{Message:'Fixture rejected'}});
       }
       const data=fixture({url:req.url(),headers:req.headers()});
       profileTiers.push(confirmed?'Premium':'Free');
       return route.fulfill({status:200,headers,json:{Success:true,Data:{...data,SubscriptionType:confirmed?'Premium':'Free'}}});
      });
      await page.goto(base+'/'+locale+'/dashboard/upgrade',{waitUntil:'domcontentloaded'});
      await page.locator('#premium-free-code').waitFor({timeout:15000});
     }
     const toggle=page.locator('[data-celebration-sound]');
     await toggle.waitFor();
     assert.equal(await toggle.getAttribute('aria-pressed'),'false');
     assert.equal(await page.evaluate(()=>window.__celebrationAudio.contexts),0,'No autoplay on page load');
     if(enabled){await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');}
     if(kind==='answer'){
      await page.locator('input[name="option"][value="10"]').check();
      await page.locator('[data-answer-submit]').click();
      if(success&&reducedMotion!=='reduce'){
       await page.locator('[data-answer-celebration] [data-celebration-seal="answer"]').waitFor({timeout:15000});
       assert.match(await page.locator('[data-celebration-points]').innerText(),/10/);
       await page.screenshot({path:'mobile-browser-results/'+tag+'-seal.png',animations:'disabled'});
      }
      await page.locator('[data-answer-dialog-heading]').waitFor({timeout:15000});
      assert.equal(await page.locator('[data-answer-celebration]').count(),0);
      assert.match(await page.locator('[data-answer-dialog-heading]').innerText(),success?(locale==='ar'?/إجابة صحيحة/:/Correct answer/):/Try again|حاول مرة أخرى/);
      const simg=page.getByAltText('Synthetic solution '+locale,{exact:true});
      if(success){
        await simg.waitFor({state:'visible',timeout:10000});
        await page.waitForFunction(alt=>Array.from(document.images).some(i=>i.alt===alt&&i.complete&&i.naturalWidth===80),'Synthetic solution '+locale);
        await page.screenshot({path:'mobile-browser-results/'+tag+'-original-visual.png',animations:'disabled'});
      }else assert.equal(await simg.count(),0,'Wrong answer must not display solution visual even with an invalid server payload');
     }else{
      await page.locator('#premium-free-code').fill('FIXTURE-ONLY');
      await page.locator('[data-premium-redeem]').click();
      if(success){
       const dialog=page.locator('[data-premium-celebration]');
       try{await dialog.waitFor({timeout:15000});}catch(error){
        console.error('PREMIUM_CELEBRATION_DIAGNOSTIC',JSON.stringify({posts,confirmed,profileTiers,alerts:await page.getByRole('alert').allTextContents(),audio:await page.evaluate(()=>window.__celebrationAudio),currentPlan:await page.locator('[data-current-plan="true"]').getAttribute('data-plan-tier').catch(()=>null)}));
        await page.screenshot({path:'mobile-browser-results/'+tag+'-failure.png',animations:'disabled'}).catch(()=>{});
        throw error;
       }
       assert(profileTiers.includes('Free')&&profileTiers.includes('Premium'),'Actual profile refresh confirms upgrade');
       assert.equal(await page.locator('[data-plan-tier="premium"][data-current-plan="true"]').count(),1);
       const seal=dialog.locator('[data-celebration-seal="premium"]');
       assert.equal(await seal.count(),1);
       assert.equal(await seal.locator('.mw-celebration-trace').evaluate(el=>getComputedStyle(el).animationName),reducedMotion==='reduce'?'none':'mw-seal-trace');
       assert(await dialog.getByRole('link',{name:locale==='ar'?'ابدأ الاستكشاف الآن':'Start exploring'}).isVisible());
       await page.screenshot({path:'mobile-browser-results/'+tag+'-seal.png',animations:'disabled'});
      }else{
       await page.locator('section#activate-premium [role="alert"]').waitFor({timeout:15000});
       assert.equal(await page.locator('[data-premium-celebration]').count(),0);
      }
     }
     assert.equal(posts,1);
     const expected=enabled&&success?(kind==='answer'?4:6):0;
     await page.waitForFunction(expected=>window.__celebrationAudio.starts.length===expected,expected);
     assert.equal(await page.evaluate(()=>window.__celebrationAudio.contexts),enabled?1:0);
      if(expected)assert.deepEqual(await page.evaluate(()=>window.__celebrationAudio.starts),kind==='answer'?[523.25,659.25,783.99,1046.5]:[261.63,392,523.25,659.25,783.99,1046.5]);
     if(enabled)await page.waitForFunction(()=>window.__celebrationAudio.closed===1);
     assert.deepEqual(incidents,[]);
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }



   // A lost response or already-finalized conflict must not require another POST.
   for (const [locale, status] of [['ar',409],['en',500]]) {
    const tag='practice-answer-recovery-'+locale+'-'+status;
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try {
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Premium'),url:base}]);
     const page=await context.newPage();
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
     let confirmed=false,posts=0;
     await page.route(url=>url.pathname==='/api/problems/1'||url.pathname==='/api/problems/submit',async route=>{
      const req=route.request();
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      if(req.method()==='POST'){
       posts++;
       confirmed=true;
       return route.fulfill({status,headers,json:{Message:status===409?'AlreadySolvedResetTopicOrStage':'Fixture response lost after commit'}});
      }
      const data=fixture({url:req.url(),headers:req.headers()});
      return route.fulfill({status:200,headers,json:{Success:true,Data:{...data,HasDiagram:false,IsSolved:confirmed,HasAttempted:confirmed,WasCorrect:confirmed?true:null,SelectedOptionId:confirmed?10:null,CorrectOptionId:confirmed?10:null,DetailedSolution:confirmed?'$1+1=2
   for(const [code,kind,stageId,profile] of [['grade-1','Grade',1,'early'],['grade-6','grade',1,'discovery'],['grade-12','grade',1,'independent'],['course-fixture','course',4,'professional'],['grade-99','grade',1,'standard'],['unknown','grade',1,'standard']]){
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const tag='ux02-'+profile+'-'+code;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     await page.route(url=>url.pathname==='/api/learning-tracks/1',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
      return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{Success:true,Data:{Track:{...track,Code:code,Kind:kind,StageId:stageId},Categories:[topic],Skills:[],Examples:[]}}});
     });
     await page.goto(base+'/en/dashboard/categories',{waitUntil:'domcontentloaded'});
     const atlas=page.locator('[data-topic-atlas]');
     await atlas.waitFor({timeout:15000});
     assert.equal(await atlas.getAttribute('data-student-presentation'),profile);
     const action=atlas.locator('[data-topic-primary]').first();
     assert.equal(await action.getAttribute('href'),'/en/dashboard/categories/1/1');
     assert.equal((await action.innerText()).trim(),'Practice','Unified practice label on paired category cards');
     const skills=atlas.locator('[data-topic-skills]').first();
     assert.equal((await skills.innerText()).trim(),'Skills');
     const actionBox=await action.boundingBox(),skillsBox=await skills.boundingBox();
     assert(actionBox.height>=48&&skillsBox.height>=48,'Both topic actions retain accessible touch targets');
     assert(Math.abs(actionBox.y-skillsBox.y)<2&&Math.abs(actionBox.width-skillsBox.width)<2,'Paired controls align and have equal width');
     if(profile==='discovery'||profile==='independent')assert(await atlas.getByText(topic.DescriptionEn,{exact:true}).isVisible());
     const summary=atlas.locator('[data-topic-summary]');
     const firstCard=atlas.locator('[data-topic-atlas-card]').first();
     assert((await summary.boundingBox()).height<160,'Mobile summary must not push practice below the first viewport');
     assert(await summary.getByRole('progressbar').isVisible(),'Keep actual track progress');
     if(profile==='early'){
      const title=firstCard.getByRole('heading',{name:topic.NameEn,exact:true});
      const headingBox=await title.boundingBox(),cardBox=await firstCard.boundingBox();
      assert(headingBox.width<=cardBox.width&&headingBox.height>0,'Early title remains visible inside its card');
      assert(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Early title does not overflow its dedicated row');
     }
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // Owner acceptance: actual paired category cards, not just a grid helper.
   for(const [locale,width,code,kind,stageId] of [
    ['ar',360,'grade-1','Grade',1],['en',390,'grade-6','Grade',1],
    ['ar',430,'grade-12','Grade',1],['en',390,'course-fixture','Course',4]
   ]){
    const tag='paired-categories-'+locale+'-'+code;
    const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',colorScheme:locale==='ar'?'dark':'light'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     const topics=[topic,{...lockedTopic,IsFree:true},{...lockedTopic2,IsFree:true}];
     await page.route(url=>url.pathname==='/api/learning-tracks/1',route=>route.fulfill({headers,json:{Success:true,Data:{Track:{...track,Code:code,Kind:kind,StageId:stageId},Categories:topics,Skills:[],Examples:[]}}}));
     await page.route(url=>url.pathname==='/api/users/learning-track',route=>route.fulfill({headers,json:{Success:true,Data:{Enabled:true,StageId:stageId,TrackId:1,Track:{...track,Code:code,Kind:kind,StageId:stageId}}}}));
     await page.route(url=>url.pathname==='/api/users/learning-stage',route=>route.fulfill({headers,json:{Success:true,Data:{StageId:stageId}}}));
     await page.route(url=>url.pathname==='/api/stages/'+stageId+'/tracks',route=>route.fulfill({headers,json:{Success:true,Data:{Enabled:true,Items:[{...track,StageId:stageId,Code:code,Kind:kind,ProblemsCount:60,CategoriesCount:3,SkillsCount:0,FreeProblemsCount:60}]}}}));
     await page.route(url=>url.pathname==='/api/users/profile',route=>route.fulfill({headers,json:{Success:true,Data:{Id:1,FullName:'Responsive Fixture Student',Email:'responsive-fixture@example.invalid',Role:'Student',SubscriptionType:'Premium',CurrentStageId:stageId}}}));
     await page.route(url=>url.pathname==='/api/users/learning-tracks/1/progress',route=>route.fulfill({headers,json:{Success:true,Data:{TrackId:1,StageId:stageId,TrackPracticeIsolationEnabled:true,ProblemsCount:60,Solved:0,CompletionPercent:0,Categories:topics.map(t=>({CategoryId:t.Id,ProblemsCount:20,IsLocked:false,Solved:0,Attempted:0,Mastered:0}))}}}));
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     const workspace=page.locator('[data-topic-atlas]');
     await workspace.waitFor({timeout:15000});
     assert.equal(await workspace.getAttribute('data-student-presentation'),stageId===4?'professional':code==='grade-1'?'early':code==='grade-6'?'discovery':'independent');
     const cards=workspace.locator('[data-topic-atlas-card]');
     await cards.nth(2).waitFor({timeout:15000});
     const rects=await cards.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,overflow:n.scrollWidth>n.clientWidth+1};}));
     assert.equal(rects.length,3);
     assert(Math.abs(rects[0].y-rects[1].y)<2,'First two categories share a row');
     assert(Math.abs(rects[0].x-rects[1].x)>rects[0].w-1,'Separate side-by-side cards');
     assert(rects[2].y>rects[0].y,'Third category wraps');
     assert(rects.every(r=>!r.overflow),'No category content overflow');
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // UX07: hints are explicit Premium actions, before any answer submission.
   for(const tier of ['Premium','Free']){
    const tag='ux07-hints-'+tier;
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student',tier),url:base}]);
     const page=await context.newPage();
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
     let posts=0,submissions=0,solutionReads=0;
     page.on('request',req=>{const p=new URL(req.url()).pathname;if(p==='/api/problems/submit')submissions++;if(p.endsWith('/premium-solution'))solutionReads++;});
     await page.route(url=>url.pathname==='/api/problems/1',async route=>{
      const req=route.request();
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      return route.fulfill({headers,json:{Success:true,Data:{...fixture({url:req.url(),headers:req.headers()}),IsSolved:false,HasAttempted:false,WasCorrect:null,SelectedOptionId:null,CorrectOptionId:null,DetailedSolution:null,AttemptCount:0,CanRetry:false,PracticeScopeId:1,PracticeCycleVersion:'fixture-cycle'}}});
     });
     await page.route(url=>url.pathname==='/api/problems/1/hints',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      assert.equal(route.request().method(),'POST');
      const body=route.request().postDataJSON();posts++;
      assert.equal(body.Level,posts);
      assert.equal(body.PracticeScopeId,1);
      assert.equal(body.PracticeCycleVersion,'fixture-cycle');
      return route.fulfill({headers,json:{Success:true,Data:{ProblemId:1,Available:true,HintCount:2,RevealedCount:posts,Hints:Array.from({length:posts},(_,i)=>({Level:i+1,Text:'Fixture hint '+(i+1)}))}}});
     });
     await page.goto(base+'/en/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
     const panel=page.locator('[data-problem-hints]');
     await panel.waitFor({timeout:15000});
     assert.equal(posts,0,'No automatic hint reveal');
     if(tier==='Premium'){
      const reveal=panel.locator('[data-reveal-hint]');
      await reveal.click();
      await panel.getByText('Fixture hint 1',{exact:true}).waitFor({timeout:15000});
      assert.equal(await panel.getByText('Fixture hint 2',{exact:true}).count(),0);
      await reveal.click();
      await panel.getByText('Fixture hint 2',{exact:true}).waitFor({timeout:15000});
      assert.equal(await reveal.count(),0);
      assert.equal(posts,2);
     }else{
      assert.equal(await panel.locator('[data-reveal-hint]').count(),0);
      await panel.getByRole('button',{name:'Premium hints'}).click();
      await page.getByRole('dialog').waitFor();
      assert.equal(posts,0);
     }
     assert.equal(submissions,0);
     assert.equal(solutionReads,0);
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX06: one basic recommendation, direct existing practice route, no protected report reads.
   for(const [locale,legacy] of [['ar',false],['en',true]])for(const scheme of ['light','dark'])for(const width of [390,768,1440]){
    const tag='ux06-basic-'+locale+(legacy?'-legacy':'-track')+'-'+scheme+'-'+width;
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Free'),url:base}]);
     const page=await context.newPage();
     const protectedReads=[];
     page.on('request',req=>{if(/\/api\/users\/(current-grade-report|premium-analytics)/.test(new URL(req.url()).pathname))protectedReads.push(req.url());});
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     const response=(route,Data)=>route.fulfill({headers,json:{Success:true,Data}});
     await page.route(url=>url.pathname==='/api/users/journey',route=>response(route,{StageId:1,TrackId:legacy?null:1,NameAr:track.NameAr,NameEn:track.NameEn,TotalProblems:40,SolvedProblems:2,TotalPoints:20,Categories:[
       {CategoryId:1,NameAr:'الأعداد',NameEn:'Numbers',TotalProblems:10,SolvedProblems:2,AttemptedProblems:3,IsLocked:false,MasteredProblems:1},
       {CategoryId:2,NameAr:'الجبر',NameEn:'Algebra',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:false,MasteredProblems:0},
       {CategoryId:3,NameAr:'الهندسة',NameEn:'Geometry',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:true,MasteredProblems:0},
       {CategoryId:4,NameAr:'القياس',NameEn:'Measurement',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:true,MasteredProblems:0}
     ]}));
     if(legacy)await page.route(url=>url.pathname==='/api/users/learning-track',route=>response(route,{Enabled:false,StageId:1,TrackId:null,Track:null}));
     await page.goto(base+'/'+locale+'/dashboard/analytics',{waitUntil:'domcontentloaded'});
     const root=page.locator('[data-basic-journey]');
     await root.locator('[data-journey-recommendation]').waitFor({timeout:15000});
     const expected='/'+locale+(legacy?'/dashboard/problems?stageId=1&categoryId=1':'/dashboard/categories/1/1');
     assert.equal(await root.locator('[data-journey-recommendation] a').getAttribute('href'),expected);
     assert.equal(await root.locator('[data-journey-recommendation]').getByText(locale==='ar'?'أنت هنا':'You are here',{exact:true}).count(),1,'Exactly one current station marker');
     assert.equal(await root.locator('[data-report-export-actions],[data-grade-metrics]').count(),0,'Basic journey must not display protected export or accuracy');
     assert.equal(await root.locator('[data-journey-station]').count(),4);
     assert.equal(await root.locator('[data-locked="true"]').count(),2);
     assert.equal(await root.locator('[data-locked="true"] a').count(),0);
     assert.equal(await root.locator('[data-journey-station] a').count(),2);
     assert.equal(await root.locator('[data-journey-continue-label]').count(),1);
     await page.locator('[data-basic-journey-actions] a[href*="error-notebook"]').waitFor({timeout:15000});
     assert.deepEqual(protectedReads,[]);
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true,animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX05: independent local fixtures cover daily entry/terminal/invalid/locked states.
   for(const [locale,scenario] of [['ar','new'],['en','complete'],['ar','empty'],['en','wrong-stage'],['ar','duplicate'],['en','error'],['ar','free']]){
    const tag='ux05-'+locale+'-'+scenario;
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:locale==='ar'?'dark':'light',reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student',scenario==='free'?'Free':'Premium'),url:base}]);
     const page=await context.newPage();
     let reads=0;
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     await page.route(url=>url.pathname==='/api/users/daily-challenge',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      reads++;
      if(scenario==='error')return route.fulfill({status:503,headers,json:{Success:false,Message:'Fixture unavailable'}});
      const Problems=scenario==='empty'?[]:[0,1,2].map((i)=>({Id:scenario==='duplicate'?201:201+i,CategoryId:1,TitleAr:'مسألة '+i,TitleEn:'Question '+i,Points:10,IsAnswered:scenario==='complete',IsSolved:scenario==='complete'&&i<2}));
      return route.fulfill({headers,json:{Success:true,Data:{DateUtc:'2026-12-03',StageId:scenario==='wrong-stage'?2:1,TrackId:1,Total:5,Completed:0,Correct:0,Problems}}});
     });
     await page.goto(base+'/'+locale+'/dashboard/daily-challenge',{waitUntil:'domcontentloaded'});
     const root=page.locator('[data-competition-studio="challenge"]');
     await root.waitFor({timeout:15000});
     const primary=root.locator('[data-challenge-primary]');
     if(scenario==='new'){
      await primary.waitFor({timeout:15000});
      assert.equal((await primary.innerText()).trim(),'ابدأ التحدي');
      assert.equal(await root.locator('[data-current="true"]').count(),1);
      assert.equal(await root.locator('[data-challenge-progress]').getByText('0 / 3',{exact:true}).count(),1);
      assert.equal(await primary.getAttribute('href'),'/ar/dashboard/problems/201?daily=2026-12-03&stageId=1&step=0');
     }else if(scenario==='complete'){
      await root.getByText('Challenge complete!',{exact:true}).waitFor({timeout:15000});
      assert.equal(await root.getByText('2 correct · 1 to review',{exact:true}).count(),1);
      assert.equal(await root.locator('[data-challenge-progress]').getByText('3 / 3',{exact:true}).count(),1);
     }else if(scenario==='empty'){
      const empty=root.locator('[data-challenge-empty]');
      await empty.getByText('لا توجد مسائل جديدة لتحدي اليوم.',{exact:true}).waitFor({timeout:15000});
      assert.equal(await root.locator('[data-challenge-progress],[data-expedition="daily"]').count(),0,'Empty inventory must not show a 0/0 progress rail');
      assert.equal(await empty.locator('a').getAttribute('href'),'/ar/dashboard/analytics');
     }else if(scenario==='free'){
      await root.getByText('التحدي من مزايا Premium',{exact:true}).waitFor({timeout:15000});
      assert.equal(reads,0,'Free account must not request the Premium challenge');
     }else{
      await root.getByRole('alert').filter({hasText:locale==='ar'?'تعذر تحميل تحدي اليوم.':'Daily challenge could not load.'}).waitFor({timeout:15000});
     }
     if(scenario!=='new')assert.equal(await primary.count(),0,'No playable CTA for terminal or unverified state');
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // Verify actual rendered WebGL pixels in isolated Chromium software GPU,
   // plus both accessible fallback paths. No changes to other browser fixtures.
   {
    const sceneBrowser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    try{
     for(const mode of ['webgl','reduced','unavailable']){
      const context=await sceneBrowser.newContext({viewport:{width:390,height:844},colorScheme:'dark',reducedMotion:mode==='reduced'?'reduce':'no-preference'});
      try{
       await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
       await context.addCookies([{name:'token',value:token('Student'),url:base}]);
       if(mode==='unavailable')await context.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};
       });
       const page=await context.newPage();
       for(const [kind,path,ready] of [
        ['journey','/dashboard/analytics','[data-current-grade-report] [data-journey-station]'],
        ['challenge','/dashboard/daily-challenge','[data-challenge-primary]'],
        ['exam','/dashboard/exams','[data-exam-setup]'],
       ]){
        const tag='math-scene-'+kind+'-'+mode;
        try{
         await page.goto(base+'/en'+path,{waitUntil:'domcontentloaded'});
         await page.locator(ready).first().waitFor({timeout:15000});
         if(kind==='challenge'){
          const progress=page.locator('[data-challenge-progress]');
          const trail=progress.locator('[data-expedition="daily"]');
          assert.equal(await progress.locator('[data-student-math-scene]').count(),0,'Removed separate decorative tile must not return');
          const meter=progress.getByRole('progressbar');
          assert(await meter.isVisible());
          assert.equal(await meter.evaluate(el=>el.value),2);
          assert.equal(await meter.evaluate(el=>el.max),5);
          assert.equal(await trail.locator('li').count(),5);
          assert.equal(await trail.locator('svg polyline').count(),1);
          const rects=await trail.locator('li').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y};}));
          assert(rects[0].y<rects[1].y&&rects[1].y>rects[2].y,'Stations form a staggered adventure path');
          assert.equal(await trail.locator('a').count(),1,'Only current station navigates');
          assert((await progress.locator('[data-challenge-primary]').boundingBox()).height>=48);
          await progress.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
          console.log('PASS',tag);
          continue;
         }
         const scene=page.locator('[data-student-math-scene="'+kind+'"]');
         await scene.waitFor({timeout:15000});
         assert.equal(await scene.count(),1);
         assert.equal(await scene.getAttribute('aria-hidden'),'true');
         if(mode==='webgl'){
          await scene.locator('canvas').waitFor({state:'visible',timeout:15000});
          await page.waitForFunction(kind=>{const el=document.querySelector('[data-student-math-scene="'+kind+'"]');return el?.dataset.renderer==='webgl'&&el?.dataset.motion==='idle';},kind,{timeout:15000});
          const pixels=()=>scene.locator('canvas').evaluate(canvas=>{
           const gl=canvas.getContext('webgl');
           if(!gl||gl.isContextLost())throw new Error('WebGL unavailable');
           const bytes=new Uint8Array(canvas.width*canvas.height*4);
           gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
           let ink=0,hash=2166136261;
           for(let i=0;i<bytes.length;i++){hash=Math.imul(hash^bytes[i],16777619);if(i%4===3&&bytes[i]>0)ink++;}
           return {ink,hash};
          });
          if(kind==='journey'){
           await page.waitForFunction(()=>document.querySelector('[data-map-renderer]')?.getAttribute('data-map-renderer')==='webgl');
           const mapInk=await page.locator('[data-journey-map-light]').evaluate(c=>{const gl=c.getContext('webgl');const bytes=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes.some((v,i)=>i%4===3&&v>0);});
           assert(mapInk,'GPU map highlights actual current world');
          }
          const resting=await pixels();
          assert(resting.ink>100,'Actual nontransparent GPU output');
          await page.waitForTimeout(200);
          assert.deepEqual(await pixels(),resting,'Finished scene must remain stable');
          const box=await scene.boundingBox();
          await page.mouse.move(box.x+box.width*.85,box.y+box.height*.25);
          assert.notEqual((await pixels()).hash,resting.hash,'Pointer must change the rendered projection');
          await page.mouse.move(0,0);
          assert.deepEqual(await pixels(),resting,'Pointer exit restores pose');
         }else{
          assert.equal(await scene.getAttribute('data-renderer'),'svg');
          assert(await scene.locator('svg').isVisible(),'Original vector fallback remains visible');
          assert.equal(await scene.locator('canvas').evaluate(el=>getComputedStyle(el).visibility),'hidden');
         }
         await scene.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
         console.log('PASS',tag);
        }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
       }
      }finally{await context.close();}
     }
    }finally{await sceneBrowser.close();}
   }

   // UX04 baseline: cold document entry vs same-session client navigation.
   // Fixed fixture data, no production requests, no auth headers or payloads in the report.
   for(const [name,path,ready] of [
     ['badges','/dashboard/achievements','[data-achievement-gallery="full"] [data-badge-state]'],
     ['errors','/dashboard/error-notebook','[data-practice-collection="errors"] article'],
     ['topics','/dashboard/categories','[data-topic-atlas-card]'],
     ['journey','/dashboard/analytics','[data-current-grade-report] [data-journey-station]'],
     ['daily','/dashboard/daily-challenge','[data-challenge-primary]'],
   ]){
    const tag='ux04-'+name;
    const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     if(name==='errors'){
      const items=[104,105].map((Id,index)=>({Id,Title:'Fixture review '+Id,StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',AttemptCount:3,IncorrectAttempts:2,CorrectAttempts:1,MasteryStatus:'NeedsReview',IsArchived:false,NextReviewAt:index===0?'2026-01-01T10:00:00Z':'2027-01-01T10:00:00Z',LastAttemptAt:'2026-01-01T09:00:00Z'}));
      await page.route(url=>url.pathname==='/api/users/error-notebook',async route=>{
       const dueOnly=new URL(route.request().url()).searchParams.get('dueOnly')==='true';
       const rows=dueOnly?items.slice(0,1):items;
       const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','access-control-expose-headers':'X-Total-Count,X-Due-Count','x-total-count':String(rows.length),'x-due-count':'1'};
       if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
       return route.fulfill({status:200,headers,json:{Success:true,Data:rows}});
      });
     }
     let sample=null;
     const inflight=new Map();
     page.on('request',req=>{
      const url=new URL(req.url());
      if(!sample||url.hostname!=='127.0.0.1'||!url.pathname.startsWith('/api/')||req.method()!=='GET')return;
      const item={path:url.pathname,startMs:Math.round(performance.now()-sample.start),endMs:null,status:null};
      sample.requests.push(item);inflight.set(req,{item,start:sample.start});
     });
     page.on('response',res=>{const row=inflight.get(res.request());if(row)row.item.status=res.status();});
     page.on('requestfinished',req=>{const row=inflight.get(req);if(row){row.item.endMs=Math.round(performance.now()-row.start);inflight.delete(req);}});
     page.on('requestfailed',req=>{const row=inflight.get(req);if(row){row.item.endMs=Math.round(performance.now()-row.start);row.item.failed=true;inflight.delete(req);}});
     async function measure(phase,navigate,selector,waitForState){
      sample={start:performance.now(),requests:[]};
      await navigate();
      await page.locator(selector).first().waitFor({state:'visible',timeout:15000});
      if(waitForState)await waitForState();
      const readyMs=Math.round(performance.now()-sample.start);
      // Fixed observation tail includes immediate background refetches, not periodic polling.
      await page.waitForTimeout(500);
      const requests=sample.requests.map(row=>({...row}));
      const counts={};
      for(const row of requests)counts[row.path]=(counts[row.path]||0)+1;
      const result={tag,phase,readyMs,observationTailMs:500,apiGetCount:requests.length,counts,waterfall:requests};
      performanceSamples.push(result);
      console.log('PERF',JSON.stringify(result));
      if(name==='badges'&&phase==='warm')assert.equal(counts['/api/users/achievements']??0,0,'Warm badge revisit should reuse the existing result');
      if(name==='errors'&&['warm','due-filter','all-filter'].includes(phase))assert.equal(counts['/api/users/error-notebook']??0,phase==='due-filter'?1:0,'Notebook reuses successful scoped pages; only the first due filter needs a read');
      assert(Number.isFinite(readyMs)&&readyMs>=0);
      sample=null;
     }
     const nav=href=>page.locator('[data-student-sidebar] a[href="/en'+href+'"]').click();
     await measure('cold',()=>page.goto(base+'/en'+path,{waitUntil:'domcontentloaded'}),ready);
     await nav('/dashboard/settings');
     await page.waitForURL('**/dashboard/settings');
     await page.locator('[data-student-grid-header]').first().waitFor({state:'visible'});
     await measure('warm',()=>nav(path),ready);
     if(name==='errors'){
      const collection=page.locator('[data-practice-collection="errors"]');
      const due=collection.locator('button[aria-pressed]').first();
      const waitForReviewState=async(dueOnly)=>{
       await page.waitForFunction(expected=>{
        const root=document.querySelector('[data-practice-collection="errors"]');
        if(!root)return false;
        const rows=Array.from(root.querySelectorAll('article')).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
        const pressed=root.querySelector('button[aria-pressed]')?.getAttribute('aria-pressed');
        return pressed===String(expected)&&rows.length===(expected?1:2)&&rows.some(el=>el.textContent.includes('Fixture review 104'))&&rows.some(el=>el.textContent.includes('Fixture review 105'))===!expected;
       },dueOnly,{timeout:15000});
      };
      await measure('due-filter',()=>due.click(),'[data-practice-collection="errors"] article:has-text("Fixture review 104")',()=>waitForReviewState(true));
      await measure('all-filter',()=>due.click(),'[data-practice-collection="errors"] article:has-text("Fixture review 105")',()=>waitForReviewState(false));
     }
     if(name==='topics'){
      const practice='[data-topic-practice] a[href*="/dashboard/problems/"]';
      const openTopic=()=>page.locator('[data-topic-atlas-card] [data-topic-heading-link][href="/en/dashboard/categories/1/1"]').first().click();
      await measure('practice-first',openTopic,practice);
      await nav('/dashboard/categories');
      await page.locator(ready).first().waitFor({state:'visible',timeout:15000});
      await measure('practice-revisit',openTopic,practice);
     }
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX03: exercise the existing selection route with isolated, observable writes.
   for(const [locale,scenario] of [['ar','same'],['en','different'],['ar','cancel'],['en','empty'],['ar','network'],['en','legacy'],['en','mismatch'],['ar','rejected']]){
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:locale==='ar'?'dark':'light'});
    const tag='ux03-'+locale+'-'+scenario;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const writes=[];
     const nextStage=scenario==='same'||scenario==='cancel'||scenario==='mismatch'||scenario==='rejected'?1:2;
     const nextTrack=nextStage===1?2:7;
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT,OPTIONS'};
     const data=(route,value,status=200)=>route.fulfill({status,headers,json:status===200?{Success:true,Data:value}:{Success:false,Message:'Fixture request failed'}});
     await page.route(url=>/^\/api\/(stages\/\d+\/tracks|users\/learning-(stage|track))$/.test(url.pathname),async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      if(req.method()==='PUT'){
       const body=req.postDataJSON();
       writes.push({path,body});
       if(scenario==='rejected')return data(route,null,503);
       if(path.endsWith('/learning-stage'))return data(route,{StageId:body.StageId});
       return data(route,{Enabled:true,StageId:nextStage,TrackId:scenario==='mismatch'?999:body.TrackId});
      }
      if(path.endsWith('/learning-stage'))return data(route,{StageId:1,HasSelectedStage:true});
      if(path.endsWith('/learning-track'))return data(route,{Enabled:true,StageId:1,TrackId:1,Track:track});
      const stageId=Number(path.split('/')[3]);
      const row=(id,code)=>({...track,Id:id,StageId:stageId,Code:code,NameAr:'صف '+id,NameEn:'Grade '+id,ProblemsCount:20,FreeProblemsCount:20});
      if(stageId===2&&scenario==='network')return data(route,null,503);
      if(stageId===2&&scenario==='legacy')return data(route,{Enabled:false,Items:[]});
      if(stageId===2&&scenario==='empty')return data(route,{Enabled:true,Items:[]});
      return data(route,{Enabled:true,Items:stageId===1?[row(1,'grade-1'),row(2,'grade-2')]:[row(7,'grade-7')]});
     });
     await page.goto(base+'/'+locale+'/learning-stage',{waitUntil:'domcontentloaded'});
     await page.locator('[data-stage-choice="1"]').waitFor({timeout:15000});
     const save=page.locator('[data-stage-save]');
     await page.locator('[data-stage-choice="'+nextStage+'"]').click();
     if(scenario==='empty'||scenario==='network'){
      await page.getByRole('alert').filter({hasText:scenario==='empty'?(locale==='ar'?'لا تتوفر صفوف':'No published grades'):(locale==='ar'?'تعذّر تحميل المسارات':'Could not load learning tracks')}).waitFor({timeout:15000});
      assert(await save.isDisabled(),'Unavailable catalog must prevent save');
      assert.deepEqual(writes,[]);
     }else{
      if(scenario!=='legacy'){
       const grade=page.locator('[data-track-choice="'+nextTrack+'"]');
       await grade.waitFor({timeout:15000});
       await grade.click();
       assert.equal(await grade.getAttribute('aria-pressed'),'true');
      }
      await page.waitForFunction(()=>!document.querySelector('[data-stage-save]')?.disabled);
      assert.deepEqual(writes,[],'Choosing without saving must not mutate the account');
      if(scenario==='cancel'){
       await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
       assert.deepEqual(writes,[]);
      }else{
       await save.click();
       if(scenario==='mismatch'||scenario==='rejected'){
        await page.locator('[role="alert"]').filter({hasText:/Fixture request failed|Could not save your stage|تعذر حفظ المرحلة/}).waitFor({timeout:15000});
        assert(page.url().endsWith('/learning-stage'),'Invalid response must not navigate');
       }else{
        await page.waitForURL('**/dashboard',{timeout:15000});
       }
       assert.deepEqual(writes,[scenario==='legacy'?{path:'/api/users/learning-stage',body:{StageId:2}}:{path:'/api/users/learning-track',body:{TrackId:nextTrack}}]);
      }
     }
     if(scenario==='empty'||scenario==='network'||scenario==='cancel')assert.deepEqual(writes,[]);
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // Production-only targeted hydration gate. Reproduce the failing viewport
   // using both fresh and reused documents. No retries may erase a failure.
   for(const scheme of ['dark','light']){
    const context=await browser.newContext({viewport:{width:430,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     for(let round=0;round<3;round++){
      const page=await context.newPage();
      const incidents=[];
      await traceHydration(context,page,'auth-hydration-'+scheme+'-'+round);
      page.on('pageerror',e=>incidents.push(e.stack||e.message));
      page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
      for(const path of ['/login','/forgot-password','/contact','/premium']){
       const tag='auth-hydration-en-430-'+scheme+'-'+round+path.replaceAll('/','-');
       try{
        const response=await page.goto(base+'/en'+path,{waitUntil:'domcontentloaded',timeout:25000});
        assert(response?.ok(),'HTTP '+response?.status());
        if(path==='/contact'){
          await page.locator('form.mw-contact-panel').getByRole('heading',{name:'Send a message',exact:true}).waitFor();
          await page.locator('section.mw-contact-panel').getByRole('heading',{name:'Contact information',exact:true}).waitFor();
        }else if(path==='/premium'){
          await page.locator('[data-plan-comparison] [data-plan-tier="premium"]').waitFor();
        }else{
          await page.locator('.mw-auth-panel h1').waitFor();
        }
        await page.waitForTimeout(900);
        if(path==='/contact'){
          assert.equal(await page.locator('form.mw-contact-panel').count(),1);
        }else if(path==='/premium'){
          assert.equal(await page.locator('[data-plan-comparison] [data-plan-tier]').count(),2);
          assert.equal(await page.locator('[data-plan-comparison] [data-current-plan="true"]').count(),0);
        }else{
          assert.equal(await page.locator('.mw-auth-panel').count(),1);
          assert.equal(await page.locator('.mw-auth-panel form').count(),1);
        }
        assert.equal(incidents.length,0,incidents.join('; '));
        console.log('PASS',tag);
       }catch(e){
        errors.push(tag+': '+e.message);
        console.error('FAIL',tag,e.message);
        fs.writeFileSync('mobile-browser-results/'+tag+'.json',JSON.stringify({incidents,url:page.url()},null,2));
        await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'}).catch(()=>{});
       }finally{incidents.length=0;}
      }
      await page.close();
     }
    }finally{await context.close();}
   }
   // Validate actual geometric background in both motion preferences.
   for(const reducedMotion of ['reduce','no-preference']){
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion,colorScheme:'light'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     const page=await context.newPage();
     const errorsOnPage=[];
     page.on('pageerror',e=>errorsOnPage.push(e.message));
     await page.goto(base+'/ar/contact',{waitUntil:'domcontentloaded'});
     const bg=page.locator('[data-atlas-motion]');
     await bg.waitFor({state:'attached'});
     await page.waitForFunction(expected=>document.querySelector('[data-atlas-motion]')?.getAttribute('data-atlas-motion')===expected,reducedMotion==='reduce'?'static':'enabled');
     assert.equal(await bg.getAttribute('aria-hidden'),'true');
     // Exercise the CSS cascade with the same class combinations used by shared actions.
     const actionAnimations=await page.evaluate(()=>{
       const probes=[['button','atlas-action bg-primary'],['a','atlas-action bg-primary'],['button','atlas-action sr-wave-button']];
       return probes.map(([tag,classes])=>{
         const el=document.createElement(tag);el.className=classes;document.body.appendChild(el);
         const animation=getComputedStyle(el).animationName;el.remove();return animation;
       });
     });
     assert.deepEqual(actionAnimations,['none','none','none']);
     // Real production CSS cascade: semantic utility classes must not
     // override the geometric fill on combined primary actions.
     const actionStates=await page.evaluate(()=>{
       const host=document.createElement('div');
       host.style.cssText='position:fixed;top:80px;left:20px;z-index:10000;background:var(--color-card);padding:8px';
       const classes=['mw-button-standard mw-button-primary mw-button-semantic','mw-button-standard mw-button-secondary mw-button-semantic','mw-button-standard mw-button-semantic'];
       const nodes=classes.map(c=>{const el=document.createElement('button');el.className=c;el.textContent='Fixture action';el.style.padding='12px';host.appendChild(el);return el;});
       document.body.appendChild(host);
       const result=nodes.map(el=>{const st=getComputedStyle(el);return {radius:st.borderRadius,animation:st.animationName,transition:st.transitionProperty,duration:st.transitionDuration};});
       host.remove();return result;
     });
     assert(actionStates.every(s=>s.radius==='0px'&&s.animation==='none'),'Standard actions remain square and finite');
     if(reducedMotion==='no-preference'){
       assert(actionStates[0].transition.includes('background-position'),'Primary fill retains its transition on combined semantic class');
       assert(actionStates[1].transition.includes('background-size'),'Secondary fill retains its transition on combined semantic class');
     }else{
       assert(actionStates.every(s=>s.transition==='none'||s.duration.split(',').every(d=>parseFloat(d)===0)),'Reduced motion disables action transitions');
     }

     assert.equal(await bg.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
     await page.waitForTimeout(1600);
     assert.equal(errorsOnPage.length,0,errorsOnPage.join('; '));
     await page.screenshot({path:'mobile-browser-results/atlas-'+reducedMotion+'.png',animations:'disabled'});
     console.log('PASS Atlas motion',reducedMotion);
    }catch(e){errors.push('Atlas '+reducedMotion+': '+e.message);}
    finally{await context.close();}
   }
  }finally{await browser.close();fs.writeFileSync('mobile-browser-results/report.json',JSON.stringify({errors,performance:{environment:'Chromium CI, local isolated fixtures, unthrottled; includes automation and two animation frames; not Core Web Vitals',samples:performanceSamples}},null,2))}
  assert.equal(errors.length,0,errors.join('\n'));
 }
 run().catch(error=>{console.error(error);process.exitCode=1});
}
:null,AttemptCount:confirmed?1:0,CanRetry:false,IsInErrorNotebook:false,MasteryStatus:confirmed?'Mastered':'New'}}});
     });
     await page.goto(base+'/'+locale+'/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
     await page.locator('input[name="option"][value="10"]').check();
     await page.locator('[data-answer-submit]').click();
     const dialog=page.getByRole('dialog');
     await dialog.waitFor({timeout:15000});
     assert.match(await dialog.locator('[data-answer-dialog-heading]').innerText(),/إجابة صحيحة|Correct answer/);
     assert.equal(await page.locator('[data-answer-submit]').count(),0,'A committed answer must not be editable');
     assert.equal(await page.locator('[data-answer-celebration]').count(),0,'Recovered answer must not replay celebration');
     const next=dialog.getByRole('link',{name:locale==='ar'?'المسألة التالية':'Next problem',exact:true});
     await next.waitFor({timeout:15000});
     await next.click();
     await page.waitForURL('**/dashboard/problems/2?trackId=1&categoryId=1');
     assert.equal(posts,1,'Recovery never resubmits an answer');
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // UX02: display profiles use only existing track detail; preserve practice access.
   for(const [code,kind,stageId,profile] of [['grade-1','Grade',1,'early'],['grade-6','grade',1,'discovery'],['grade-12','grade',1,'independent'],['course-fixture','course',4,'professional'],['grade-99','grade',1,'standard'],['unknown','grade',1,'standard']]){
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const tag='ux02-'+profile+'-'+code;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     await page.route(url=>url.pathname==='/api/learning-tracks/1',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
      return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{Success:true,Data:{Track:{...track,Code:code,Kind:kind,StageId:stageId},Categories:[topic],Skills:[],Examples:[]}}});
     });
     await page.goto(base+'/en/dashboard/categories',{waitUntil:'domcontentloaded'});
     const atlas=page.locator('[data-topic-atlas]');
     await atlas.waitFor({timeout:15000});
     assert.equal(await atlas.getAttribute('data-student-presentation'),profile);
     const action=atlas.locator('[data-topic-primary]').first();
     assert.equal(await action.getAttribute('href'),'/en/dashboard/categories/1/1');
     assert.equal((await action.innerText()).trim(),'Practice','Unified practice label on paired category cards');
     const skills=atlas.locator('[data-topic-skills]').first();
     assert.equal((await skills.innerText()).trim(),'Skills');
     const actionBox=await action.boundingBox(),skillsBox=await skills.boundingBox();
     assert(actionBox.height>=48&&skillsBox.height>=48,'Both topic actions retain accessible touch targets');
     assert(Math.abs(actionBox.y-skillsBox.y)<2&&Math.abs(actionBox.width-skillsBox.width)<2,'Paired controls align and have equal width');
     if(profile==='discovery'||profile==='independent')assert(await atlas.getByText(topic.DescriptionEn,{exact:true}).isVisible());
     const summary=atlas.locator('[data-topic-summary]');
     const firstCard=atlas.locator('[data-topic-atlas-card]').first();
     assert((await summary.boundingBox()).height<160,'Mobile summary must not push practice below the first viewport');
     assert(await summary.getByRole('progressbar').isVisible(),'Keep actual track progress');
     if(profile==='early'){
      const title=firstCard.getByRole('heading',{name:topic.NameEn,exact:true});
      const headingBox=await title.boundingBox(),cardBox=await firstCard.boundingBox();
      assert(headingBox.width<=cardBox.width&&headingBox.height>0,'Early title remains visible inside its card');
      assert(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Early title does not overflow its dedicated row');
     }
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // Owner acceptance: actual paired category cards, not just a grid helper.
   for(const [locale,width,code,kind,stageId] of [
    ['ar',360,'grade-1','Grade',1],['en',390,'grade-6','Grade',1],
    ['ar',430,'grade-12','Grade',1],['en',390,'course-fixture','Course',4]
   ]){
    const tag='paired-categories-'+locale+'-'+code;
    const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',colorScheme:locale==='ar'?'dark':'light'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     const topics=[topic,{...lockedTopic,IsFree:true},{...lockedTopic2,IsFree:true}];
     await page.route(url=>url.pathname==='/api/learning-tracks/1',route=>route.fulfill({headers,json:{Success:true,Data:{Track:{...track,Code:code,Kind:kind,StageId:stageId},Categories:topics,Skills:[],Examples:[]}}}));
     await page.route(url=>url.pathname==='/api/users/learning-track',route=>route.fulfill({headers,json:{Success:true,Data:{Enabled:true,StageId:stageId,TrackId:1,Track:{...track,Code:code,Kind:kind,StageId:stageId}}}}));
     await page.route(url=>url.pathname==='/api/users/learning-stage',route=>route.fulfill({headers,json:{Success:true,Data:{StageId:stageId}}}));
     await page.route(url=>url.pathname==='/api/stages/'+stageId+'/tracks',route=>route.fulfill({headers,json:{Success:true,Data:{Enabled:true,Items:[{...track,StageId:stageId,Code:code,Kind:kind,ProblemsCount:60,CategoriesCount:3,SkillsCount:0,FreeProblemsCount:60}]}}}));
     await page.route(url=>url.pathname==='/api/users/profile',route=>route.fulfill({headers,json:{Success:true,Data:{Id:1,FullName:'Responsive Fixture Student',Email:'responsive-fixture@example.invalid',Role:'Student',SubscriptionType:'Premium',CurrentStageId:stageId}}}));
     await page.route(url=>url.pathname==='/api/users/learning-tracks/1/progress',route=>route.fulfill({headers,json:{Success:true,Data:{TrackId:1,StageId:stageId,TrackPracticeIsolationEnabled:true,ProblemsCount:60,Solved:0,CompletionPercent:0,Categories:topics.map(t=>({CategoryId:t.Id,ProblemsCount:20,IsLocked:false,Solved:0,Attempted:0,Mastered:0}))}}}));
     await page.goto(base+'/'+locale+'/dashboard/categories',{waitUntil:'domcontentloaded'});
     const workspace=page.locator('[data-topic-atlas]');
     await workspace.waitFor({timeout:15000});
     assert.equal(await workspace.getAttribute('data-student-presentation'),stageId===4?'professional':code==='grade-1'?'early':code==='grade-6'?'discovery':'independent');
     const cards=workspace.locator('[data-topic-atlas-card]');
     await cards.nth(2).waitFor({timeout:15000});
     const rects=await cards.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,overflow:n.scrollWidth>n.clientWidth+1};}));
     assert.equal(rects.length,3);
     assert(Math.abs(rects[0].y-rects[1].y)<2,'First two categories share a row');
     assert(Math.abs(rects[0].x-rects[1].x)>rects[0].w-1,'Separate side-by-side cards');
     assert(rects[2].y>rects[0].y,'Third category wraps');
     assert(rects.every(r=>!r.overflow),'No category content overflow');
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // UX07: hints are explicit Premium actions, before any answer submission.
   for(const tier of ['Premium','Free']){
    const tag='ux07-hints-'+tier;
    const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student',tier),url:base}]);
     const page=await context.newPage();
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
     let posts=0,submissions=0,solutionReads=0;
     page.on('request',req=>{const p=new URL(req.url()).pathname;if(p==='/api/problems/submit')submissions++;if(p.endsWith('/premium-solution'))solutionReads++;});
     await page.route(url=>url.pathname==='/api/problems/1',async route=>{
      const req=route.request();
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      return route.fulfill({headers,json:{Success:true,Data:{...fixture({url:req.url(),headers:req.headers()}),IsSolved:false,HasAttempted:false,WasCorrect:null,SelectedOptionId:null,CorrectOptionId:null,DetailedSolution:null,AttemptCount:0,CanRetry:false,PracticeScopeId:1,PracticeCycleVersion:'fixture-cycle'}}});
     });
     await page.route(url=>url.pathname==='/api/problems/1/hints',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      assert.equal(route.request().method(),'POST');
      const body=route.request().postDataJSON();posts++;
      assert.equal(body.Level,posts);
      assert.equal(body.PracticeScopeId,1);
      assert.equal(body.PracticeCycleVersion,'fixture-cycle');
      return route.fulfill({headers,json:{Success:true,Data:{ProblemId:1,Available:true,HintCount:2,RevealedCount:posts,Hints:Array.from({length:posts},(_,i)=>({Level:i+1,Text:'Fixture hint '+(i+1)}))}}});
     });
     await page.goto(base+'/en/dashboard/problems/1?trackId=1&categoryId=1',{waitUntil:'domcontentloaded'});
     const panel=page.locator('[data-problem-hints]');
     await panel.waitFor({timeout:15000});
     assert.equal(posts,0,'No automatic hint reveal');
     if(tier==='Premium'){
      const reveal=panel.locator('[data-reveal-hint]');
      await reveal.click();
      await panel.getByText('Fixture hint 1',{exact:true}).waitFor({timeout:15000});
      assert.equal(await panel.getByText('Fixture hint 2',{exact:true}).count(),0);
      await reveal.click();
      await panel.getByText('Fixture hint 2',{exact:true}).waitFor({timeout:15000});
      assert.equal(await reveal.count(),0);
      assert.equal(posts,2);
     }else{
      assert.equal(await panel.locator('[data-reveal-hint]').count(),0);
      await panel.getByRole('button',{name:'Premium hints'}).click();
      await page.getByRole('dialog').waitFor();
      assert.equal(posts,0);
     }
     assert.equal(submissions,0);
     assert.equal(solutionReads,0);
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX06: one basic recommendation, direct existing practice route, no protected report reads.
   for(const [locale,legacy] of [['ar',false],['en',true]])for(const scheme of ['light','dark'])for(const width of [390,768,1440]){
    const tag='ux06-basic-'+locale+(legacy?'-legacy':'-track')+'-'+scheme+'-'+width;
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student','Free'),url:base}]);
     const page=await context.newPage();
     const protectedReads=[];
     page.on('request',req=>{if(/\/api\/users\/(current-grade-report|premium-analytics)/.test(new URL(req.url()).pathname))protectedReads.push(req.url());});
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     const response=(route,Data)=>route.fulfill({headers,json:{Success:true,Data}});
     await page.route(url=>url.pathname==='/api/users/journey',route=>response(route,{StageId:1,TrackId:legacy?null:1,NameAr:track.NameAr,NameEn:track.NameEn,TotalProblems:40,SolvedProblems:2,TotalPoints:20,Categories:[
       {CategoryId:1,NameAr:'الأعداد',NameEn:'Numbers',TotalProblems:10,SolvedProblems:2,AttemptedProblems:3,IsLocked:false,MasteredProblems:1},
       {CategoryId:2,NameAr:'الجبر',NameEn:'Algebra',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:false,MasteredProblems:0},
       {CategoryId:3,NameAr:'الهندسة',NameEn:'Geometry',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:true,MasteredProblems:0},
       {CategoryId:4,NameAr:'القياس',NameEn:'Measurement',TotalProblems:10,SolvedProblems:0,AttemptedProblems:0,IsLocked:true,MasteredProblems:0}
     ]}));
     if(legacy)await page.route(url=>url.pathname==='/api/users/learning-track',route=>response(route,{Enabled:false,StageId:1,TrackId:null,Track:null}));
     await page.goto(base+'/'+locale+'/dashboard/analytics',{waitUntil:'domcontentloaded'});
     const root=page.locator('[data-basic-journey]');
     await root.locator('[data-journey-recommendation]').waitFor({timeout:15000});
     const expected='/'+locale+(legacy?'/dashboard/problems?stageId=1&categoryId=1':'/dashboard/categories/1/1');
     assert.equal(await root.locator('[data-journey-recommendation] a').getAttribute('href'),expected);
     assert.equal(await root.locator('[data-journey-recommendation]').getByText(locale==='ar'?'أنت هنا':'You are here',{exact:true}).count(),1,'Exactly one current station marker');
     assert.equal(await root.locator('[data-report-export-actions],[data-grade-metrics]').count(),0,'Basic journey must not display protected export or accuracy');
     assert.equal(await root.locator('[data-journey-station]').count(),4);
     assert.equal(await root.locator('[data-locked="true"]').count(),2);
     assert.equal(await root.locator('[data-locked="true"] a').count(),0);
     assert.equal(await root.locator('[data-journey-station] a').count(),2);
     assert.equal(await root.locator('[data-journey-continue-label]').count(),1);
     await page.locator('[data-basic-journey-actions] a[href*="error-notebook"]').waitFor({timeout:15000});
     assert.deepEqual(protectedReads,[]);
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',fullPage:true,animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX05: independent local fixtures cover daily entry/terminal/invalid/locked states.
   for(const [locale,scenario] of [['ar','new'],['en','complete'],['ar','empty'],['en','wrong-stage'],['ar','duplicate'],['en','error'],['ar','free']]){
    const tag='ux05-'+locale+'-'+scenario;
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:locale==='ar'?'dark':'light',reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student',scenario==='free'?'Free':'Premium'),url:base}]);
     const page=await context.newPage();
     let reads=0;
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
     await page.route(url=>url.pathname==='/api/users/daily-challenge',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      reads++;
      if(scenario==='error')return route.fulfill({status:503,headers,json:{Success:false,Message:'Fixture unavailable'}});
      const Problems=scenario==='empty'?[]:[0,1,2].map((i)=>({Id:scenario==='duplicate'?201:201+i,CategoryId:1,TitleAr:'مسألة '+i,TitleEn:'Question '+i,Points:10,IsAnswered:scenario==='complete',IsSolved:scenario==='complete'&&i<2}));
      return route.fulfill({headers,json:{Success:true,Data:{DateUtc:'2026-12-03',StageId:scenario==='wrong-stage'?2:1,TrackId:1,Total:5,Completed:0,Correct:0,Problems}}});
     });
     await page.goto(base+'/'+locale+'/dashboard/daily-challenge',{waitUntil:'domcontentloaded'});
     const root=page.locator('[data-competition-studio="challenge"]');
     await root.waitFor({timeout:15000});
     const primary=root.locator('[data-challenge-primary]');
     if(scenario==='new'){
      await primary.waitFor({timeout:15000});
      assert.equal((await primary.innerText()).trim(),'ابدأ التحدي');
      assert.equal(await root.locator('[data-current="true"]').count(),1);
      assert.equal(await root.locator('[data-challenge-progress]').getByText('0 / 3',{exact:true}).count(),1);
      assert.equal(await primary.getAttribute('href'),'/ar/dashboard/problems/201?daily=2026-12-03&stageId=1&step=0');
     }else if(scenario==='complete'){
      await root.getByText('Challenge complete!',{exact:true}).waitFor({timeout:15000});
      assert.equal(await root.getByText('2 correct · 1 to review',{exact:true}).count(),1);
      assert.equal(await root.locator('[data-challenge-progress]').getByText('3 / 3',{exact:true}).count(),1);
     }else if(scenario==='empty'){
      const empty=root.locator('[data-challenge-empty]');
      await empty.getByText('لا توجد مسائل جديدة لتحدي اليوم.',{exact:true}).waitFor({timeout:15000});
      assert.equal(await root.locator('[data-challenge-progress],[data-expedition="daily"]').count(),0,'Empty inventory must not show a 0/0 progress rail');
      assert.equal(await empty.locator('a').getAttribute('href'),'/ar/dashboard/analytics');
     }else if(scenario==='free'){
      await root.getByText('التحدي من مزايا Premium',{exact:true}).waitFor({timeout:15000});
      assert.equal(reads,0,'Free account must not request the Premium challenge');
     }else{
      await root.getByRole('alert').filter({hasText:locale==='ar'?'تعذر تحميل تحدي اليوم.':'Daily challenge could not load.'}).waitFor({timeout:15000});
     }
     if(scenario!=='new')assert.equal(await primary.count(),0,'No playable CTA for terminal or unverified state');
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }

   // Verify actual rendered WebGL pixels in isolated Chromium software GPU,
   // plus both accessible fallback paths. No changes to other browser fixtures.
   {
    const sceneBrowser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    try{
     for(const mode of ['webgl','reduced','unavailable']){
      const context=await sceneBrowser.newContext({viewport:{width:390,height:844},colorScheme:'dark',reducedMotion:mode==='reduced'?'reduce':'no-preference'});
      try{
       await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
       await context.addCookies([{name:'token',value:token('Student'),url:base}]);
       if(mode==='unavailable')await context.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};
       });
       const page=await context.newPage();
       for(const [kind,path,ready] of [
        ['journey','/dashboard/analytics','[data-current-grade-report] [data-journey-station]'],
        ['challenge','/dashboard/daily-challenge','[data-challenge-primary]'],
        ['exam','/dashboard/exams','[data-exam-setup]'],
       ]){
        const tag='math-scene-'+kind+'-'+mode;
        try{
         await page.goto(base+'/en'+path,{waitUntil:'domcontentloaded'});
         await page.locator(ready).first().waitFor({timeout:15000});
         if(kind==='challenge'){
          const progress=page.locator('[data-challenge-progress]');
          const trail=progress.locator('[data-expedition="daily"]');
          assert.equal(await progress.locator('[data-student-math-scene]').count(),0,'Removed separate decorative tile must not return');
          const meter=progress.getByRole('progressbar');
          assert(await meter.isVisible());
          assert.equal(await meter.evaluate(el=>el.value),2);
          assert.equal(await meter.evaluate(el=>el.max),5);
          assert.equal(await trail.locator('li').count(),5);
          assert.equal(await trail.locator('svg polyline').count(),1);
          const rects=await trail.locator('li').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y};}));
          assert(rects[0].y<rects[1].y&&rects[1].y>rects[2].y,'Stations form a staggered adventure path');
          assert.equal(await trail.locator('a').count(),1,'Only current station navigates');
          assert((await progress.locator('[data-challenge-primary]').boundingBox()).height>=48);
          await progress.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
          console.log('PASS',tag);
          continue;
         }
         const scene=page.locator('[data-student-math-scene="'+kind+'"]');
         await scene.waitFor({timeout:15000});
         assert.equal(await scene.count(),1);
         assert.equal(await scene.getAttribute('aria-hidden'),'true');
         if(mode==='webgl'){
          await scene.locator('canvas').waitFor({state:'visible',timeout:15000});
          await page.waitForFunction(kind=>{const el=document.querySelector('[data-student-math-scene="'+kind+'"]');return el?.dataset.renderer==='webgl'&&el?.dataset.motion==='idle';},kind,{timeout:15000});
          const pixels=()=>scene.locator('canvas').evaluate(canvas=>{
           const gl=canvas.getContext('webgl');
           if(!gl||gl.isContextLost())throw new Error('WebGL unavailable');
           const bytes=new Uint8Array(canvas.width*canvas.height*4);
           gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
           let ink=0,hash=2166136261;
           for(let i=0;i<bytes.length;i++){hash=Math.imul(hash^bytes[i],16777619);if(i%4===3&&bytes[i]>0)ink++;}
           return {ink,hash};
          });
          if(kind==='journey'){
           await page.waitForFunction(()=>document.querySelector('[data-map-renderer]')?.getAttribute('data-map-renderer')==='webgl');
           const mapInk=await page.locator('[data-journey-map-light]').evaluate(c=>{const gl=c.getContext('webgl');const bytes=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);return bytes.some((v,i)=>i%4===3&&v>0);});
           assert(mapInk,'GPU map highlights actual current world');
          }
          const resting=await pixels();
          assert(resting.ink>100,'Actual nontransparent GPU output');
          await page.waitForTimeout(200);
          assert.deepEqual(await pixels(),resting,'Finished scene must remain stable');
          const box=await scene.boundingBox();
          await page.mouse.move(box.x+box.width*.85,box.y+box.height*.25);
          assert.notEqual((await pixels()).hash,resting.hash,'Pointer must change the rendered projection');
          await page.mouse.move(0,0);
          assert.deepEqual(await pixels(),resting,'Pointer exit restores pose');
         }else{
          assert.equal(await scene.getAttribute('data-renderer'),'svg');
          assert(await scene.locator('svg').isVisible(),'Original vector fallback remains visible');
          assert.equal(await scene.locator('canvas').evaluate(el=>getComputedStyle(el).visibility),'hidden');
         }
         await scene.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
         console.log('PASS',tag);
        }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
       }
      }finally{await context.close();}
     }
    }finally{await sceneBrowser.close();}
   }

   // UX04 baseline: cold document entry vs same-session client navigation.
   // Fixed fixture data, no production requests, no auth headers or payloads in the report.
   for(const [name,path,ready] of [
     ['badges','/dashboard/achievements','[data-achievement-gallery="full"] [data-badge-state]'],
     ['errors','/dashboard/error-notebook','[data-practice-collection="errors"] article'],
     ['topics','/dashboard/categories','[data-topic-atlas-card]'],
     ['journey','/dashboard/analytics','[data-current-grade-report] [data-journey-station]'],
     ['daily','/dashboard/daily-challenge','[data-challenge-primary]'],
   ]){
    const tag='ux04-'+name;
    const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     if(name==='errors'){
      const items=[104,105].map((Id,index)=>({Id,Title:'Fixture review '+Id,StageId:1,StageName:'Primary',CategoryId:1,CategoryName:'Numbers',AttemptCount:3,IncorrectAttempts:2,CorrectAttempts:1,MasteryStatus:'NeedsReview',IsArchived:false,NextReviewAt:index===0?'2026-01-01T10:00:00Z':'2027-01-01T10:00:00Z',LastAttemptAt:'2026-01-01T09:00:00Z'}));
      await page.route(url=>url.pathname==='/api/users/error-notebook',async route=>{
       const dueOnly=new URL(route.request().url()).searchParams.get('dueOnly')==='true';
       const rows=dueOnly?items.slice(0,1):items;
       const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','access-control-expose-headers':'X-Total-Count,X-Due-Count','x-total-count':String(rows.length),'x-due-count':'1'};
       if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
       return route.fulfill({status:200,headers,json:{Success:true,Data:rows}});
      });
     }
     let sample=null;
     const inflight=new Map();
     page.on('request',req=>{
      const url=new URL(req.url());
      if(!sample||url.hostname!=='127.0.0.1'||!url.pathname.startsWith('/api/')||req.method()!=='GET')return;
      const item={path:url.pathname,startMs:Math.round(performance.now()-sample.start),endMs:null,status:null};
      sample.requests.push(item);inflight.set(req,{item,start:sample.start});
     });
     page.on('response',res=>{const row=inflight.get(res.request());if(row)row.item.status=res.status();});
     page.on('requestfinished',req=>{const row=inflight.get(req);if(row){row.item.endMs=Math.round(performance.now()-row.start);inflight.delete(req);}});
     page.on('requestfailed',req=>{const row=inflight.get(req);if(row){row.item.endMs=Math.round(performance.now()-row.start);row.item.failed=true;inflight.delete(req);}});
     async function measure(phase,navigate,selector,waitForState){
      sample={start:performance.now(),requests:[]};
      await navigate();
      await page.locator(selector).first().waitFor({state:'visible',timeout:15000});
      if(waitForState)await waitForState();
      const readyMs=Math.round(performance.now()-sample.start);
      // Fixed observation tail includes immediate background refetches, not periodic polling.
      await page.waitForTimeout(500);
      const requests=sample.requests.map(row=>({...row}));
      const counts={};
      for(const row of requests)counts[row.path]=(counts[row.path]||0)+1;
      const result={tag,phase,readyMs,observationTailMs:500,apiGetCount:requests.length,counts,waterfall:requests};
      performanceSamples.push(result);
      console.log('PERF',JSON.stringify(result));
      if(name==='badges'&&phase==='warm')assert.equal(counts['/api/users/achievements']??0,0,'Warm badge revisit should reuse the existing result');
      if(name==='errors'&&['warm','due-filter','all-filter'].includes(phase))assert.equal(counts['/api/users/error-notebook']??0,phase==='due-filter'?1:0,'Notebook reuses successful scoped pages; only the first due filter needs a read');
      assert(Number.isFinite(readyMs)&&readyMs>=0);
      sample=null;
     }
     const nav=href=>page.locator('[data-student-sidebar] a[href="/en'+href+'"]').click();
     await measure('cold',()=>page.goto(base+'/en'+path,{waitUntil:'domcontentloaded'}),ready);
     await nav('/dashboard/settings');
     await page.waitForURL('**/dashboard/settings');
     await page.locator('[data-student-grid-header]').first().waitFor({state:'visible'});
     await measure('warm',()=>nav(path),ready);
     if(name==='errors'){
      const collection=page.locator('[data-practice-collection="errors"]');
      const due=collection.locator('button[aria-pressed]').first();
      const waitForReviewState=async(dueOnly)=>{
       await page.waitForFunction(expected=>{
        const root=document.querySelector('[data-practice-collection="errors"]');
        if(!root)return false;
        const rows=Array.from(root.querySelectorAll('article')).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
        const pressed=root.querySelector('button[aria-pressed]')?.getAttribute('aria-pressed');
        return pressed===String(expected)&&rows.length===(expected?1:2)&&rows.some(el=>el.textContent.includes('Fixture review 104'))&&rows.some(el=>el.textContent.includes('Fixture review 105'))===!expected;
       },dueOnly,{timeout:15000});
      };
      await measure('due-filter',()=>due.click(),'[data-practice-collection="errors"] article:has-text("Fixture review 104")',()=>waitForReviewState(true));
      await measure('all-filter',()=>due.click(),'[data-practice-collection="errors"] article:has-text("Fixture review 105")',()=>waitForReviewState(false));
     }
     if(name==='topics'){
      const practice='[data-topic-practice] a[href*="/dashboard/problems/"]';
      const openTopic=()=>page.locator('[data-topic-atlas-card] [data-topic-heading-link][href="/en/dashboard/categories/1/1"]').first().click();
      await measure('practice-first',openTopic,practice);
      await nav('/dashboard/categories');
      await page.locator(ready).first().waitFor({state:'visible',timeout:15000});
      await measure('practice-revisit',openTopic,practice);
     }
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // UX03: exercise the existing selection route with isolated, observable writes.
   for(const [locale,scenario] of [['ar','same'],['en','different'],['ar','cancel'],['en','empty'],['ar','network'],['en','legacy'],['en','mismatch'],['ar','rejected']]){
    const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:locale==='ar'?'dark':'light'});
    const tag='ux03-'+locale+'-'+scenario;
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     await context.addCookies([{name:'token',value:token('Student'),url:base}]);
     const page=await context.newPage();
     const writes=[];
     const nextStage=scenario==='same'||scenario==='cancel'||scenario==='mismatch'||scenario==='rejected'?1:2;
     const nextTrack=nextStage===1?2:7;
     const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT,OPTIONS'};
     const data=(route,value,status=200)=>route.fulfill({status,headers,json:status===200?{Success:true,Data:value}:{Success:false,Message:'Fixture request failed'}});
     await page.route(url=>/^\/api\/(stages\/\d+\/tracks|users\/learning-(stage|track))$/.test(url.pathname),async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      if(req.method()==='PUT'){
       const body=req.postDataJSON();
       writes.push({path,body});
       if(scenario==='rejected')return data(route,null,503);
       if(path.endsWith('/learning-stage'))return data(route,{StageId:body.StageId});
       return data(route,{Enabled:true,StageId:nextStage,TrackId:scenario==='mismatch'?999:body.TrackId});
      }
      if(path.endsWith('/learning-stage'))return data(route,{StageId:1,HasSelectedStage:true});
      if(path.endsWith('/learning-track'))return data(route,{Enabled:true,StageId:1,TrackId:1,Track:track});
      const stageId=Number(path.split('/')[3]);
      const row=(id,code)=>({...track,Id:id,StageId:stageId,Code:code,NameAr:'صف '+id,NameEn:'Grade '+id,ProblemsCount:20,FreeProblemsCount:20});
      if(stageId===2&&scenario==='network')return data(route,null,503);
      if(stageId===2&&scenario==='legacy')return data(route,{Enabled:false,Items:[]});
      if(stageId===2&&scenario==='empty')return data(route,{Enabled:true,Items:[]});
      return data(route,{Enabled:true,Items:stageId===1?[row(1,'grade-1'),row(2,'grade-2')]:[row(7,'grade-7')]});
     });
     await page.goto(base+'/'+locale+'/learning-stage',{waitUntil:'domcontentloaded'});
     await page.locator('[data-stage-choice="1"]').waitFor({timeout:15000});
     const save=page.locator('[data-stage-save]');
     await page.locator('[data-stage-choice="'+nextStage+'"]').click();
     if(scenario==='empty'||scenario==='network'){
      await page.getByRole('alert').filter({hasText:scenario==='empty'?(locale==='ar'?'لا تتوفر صفوف':'No published grades'):(locale==='ar'?'تعذّر تحميل المسارات':'Could not load learning tracks')}).waitFor({timeout:15000});
      assert(await save.isDisabled(),'Unavailable catalog must prevent save');
      assert.deepEqual(writes,[]);
     }else{
      if(scenario!=='legacy'){
       const grade=page.locator('[data-track-choice="'+nextTrack+'"]');
       await grade.waitFor({timeout:15000});
       await grade.click();
       assert.equal(await grade.getAttribute('aria-pressed'),'true');
      }
      await page.waitForFunction(()=>!document.querySelector('[data-stage-save]')?.disabled);
      assert.deepEqual(writes,[],'Choosing without saving must not mutate the account');
      if(scenario==='cancel'){
       await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
       assert.deepEqual(writes,[]);
      }else{
       await save.click();
       if(scenario==='mismatch'||scenario==='rejected'){
        await page.locator('[role="alert"]').filter({hasText:/Fixture request failed|Could not save your stage|تعذر حفظ المرحلة/}).waitFor({timeout:15000});
        assert(page.url().endsWith('/learning-stage'),'Invalid response must not navigate');
       }else{
        await page.waitForURL('**/dashboard',{timeout:15000});
       }
       assert.deepEqual(writes,[scenario==='legacy'?{path:'/api/users/learning-stage',body:{StageId:2}}:{path:'/api/users/learning-track',body:{TrackId:nextTrack}}]);
      }
     }
     if(scenario==='empty'||scenario==='network'||scenario==='cancel')assert.deepEqual(writes,[]);
     await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'});
     console.log('PASS',tag);
    }catch(e){errors.push(tag+': '+e.message);console.error('FAIL',tag,e.message);}
    finally{await context.close();}
   }
   // Production-only targeted hydration gate. Reproduce the failing viewport
   // using both fresh and reused documents. No retries may erase a failure.
   for(const scheme of ['dark','light']){
    const context=await browser.newContext({viewport:{width:430,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     for(let round=0;round<3;round++){
      const page=await context.newPage();
      const incidents=[];
      await traceHydration(context,page,'auth-hydration-'+scheme+'-'+round);
      page.on('pageerror',e=>incidents.push(e.stack||e.message));
      page.on('console',m=>{if(m.type()==='error'&&/hydration|server rendered|Minified React error #418/i.test(m.text()))incidents.push(m.text());});
      for(const path of ['/login','/forgot-password','/contact','/premium']){
       const tag='auth-hydration-en-430-'+scheme+'-'+round+path.replaceAll('/','-');
       try{
        const response=await page.goto(base+'/en'+path,{waitUntil:'domcontentloaded',timeout:25000});
        assert(response?.ok(),'HTTP '+response?.status());
        if(path==='/contact'){
          await page.locator('form.mw-contact-panel').getByRole('heading',{name:'Send a message',exact:true}).waitFor();
          await page.locator('section.mw-contact-panel').getByRole('heading',{name:'Contact information',exact:true}).waitFor();
        }else if(path==='/premium'){
          await page.locator('[data-plan-comparison] [data-plan-tier="premium"]').waitFor();
        }else{
          await page.locator('.mw-auth-panel h1').waitFor();
        }
        await page.waitForTimeout(900);
        if(path==='/contact'){
          assert.equal(await page.locator('form.mw-contact-panel').count(),1);
        }else if(path==='/premium'){
          assert.equal(await page.locator('[data-plan-comparison] [data-plan-tier]').count(),2);
          assert.equal(await page.locator('[data-plan-comparison] [data-current-plan="true"]').count(),0);
        }else{
          assert.equal(await page.locator('.mw-auth-panel').count(),1);
          assert.equal(await page.locator('.mw-auth-panel form').count(),1);
        }
        assert.equal(incidents.length,0,incidents.join('; '));
        console.log('PASS',tag);
       }catch(e){
        errors.push(tag+': '+e.message);
        console.error('FAIL',tag,e.message);
        fs.writeFileSync('mobile-browser-results/'+tag+'.json',JSON.stringify({incidents,url:page.url()},null,2));
        await page.screenshot({path:'mobile-browser-results/'+tag+'.png',animations:'disabled'}).catch(()=>{});
       }finally{incidents.length=0;}
      }
      await page.close();
     }
    }finally{await context.close();}
   }
   // Validate actual geometric background in both motion preferences.
   for(const reducedMotion of ['reduce','no-preference']){
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion,colorScheme:'light'});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     const page=await context.newPage();
     const errorsOnPage=[];
     page.on('pageerror',e=>errorsOnPage.push(e.message));
     await page.goto(base+'/ar/contact',{waitUntil:'domcontentloaded'});
     const bg=page.locator('[data-atlas-motion]');
     await bg.waitFor({state:'attached'});
     await page.waitForFunction(expected=>document.querySelector('[data-atlas-motion]')?.getAttribute('data-atlas-motion')===expected,reducedMotion==='reduce'?'static':'enabled');
     assert.equal(await bg.getAttribute('aria-hidden'),'true');
     // Exercise the CSS cascade with the same class combinations used by shared actions.
     const actionAnimations=await page.evaluate(()=>{
       const probes=[['button','atlas-action bg-primary'],['a','atlas-action bg-primary'],['button','atlas-action sr-wave-button']];
       return probes.map(([tag,classes])=>{
         const el=document.createElement(tag);el.className=classes;document.body.appendChild(el);
         const animation=getComputedStyle(el).animationName;el.remove();return animation;
       });
     });
     assert.deepEqual(actionAnimations,['none','none','none']);
     // Real production CSS cascade: semantic utility classes must not
     // override the geometric fill on combined primary actions.
     const actionStates=await page.evaluate(()=>{
       const host=document.createElement('div');
       host.style.cssText='position:fixed;top:80px;left:20px;z-index:10000;background:var(--color-card);padding:8px';
       const classes=['mw-button-standard mw-button-primary mw-button-semantic','mw-button-standard mw-button-secondary mw-button-semantic','mw-button-standard mw-button-semantic'];
       const nodes=classes.map(c=>{const el=document.createElement('button');el.className=c;el.textContent='Fixture action';el.style.padding='12px';host.appendChild(el);return el;});
       document.body.appendChild(host);
       const result=nodes.map(el=>{const st=getComputedStyle(el);return {radius:st.borderRadius,animation:st.animationName,transition:st.transitionProperty,duration:st.transitionDuration};});
       host.remove();return result;
     });
     assert(actionStates.every(s=>s.radius==='0px'&&s.animation==='none'),'Standard actions remain square and finite');
     if(reducedMotion==='no-preference'){
       assert(actionStates[0].transition.includes('background-position'),'Primary fill retains its transition on combined semantic class');
       assert(actionStates[1].transition.includes('background-size'),'Secondary fill retains its transition on combined semantic class');
     }else{
       assert(actionStates.every(s=>s.transition==='none'||s.duration.split(',').every(d=>parseFloat(d)===0)),'Reduced motion disables action transitions');
     }

     assert.equal(await bg.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
     await page.waitForTimeout(1600);
     assert.equal(errorsOnPage.length,0,errorsOnPage.join('; '));
     await page.screenshot({path:'mobile-browser-results/atlas-'+reducedMotion+'.png',animations:'disabled'});
     console.log('PASS Atlas motion',reducedMotion);
    }catch(e){errors.push('Atlas '+reducedMotion+': '+e.message);}
    finally{await context.close();}
   }
  }finally{await browser.close();fs.writeFileSync('mobile-browser-results/report.json',JSON.stringify({errors,performance:{environment:'Chromium CI, local isolated fixtures, unthrottled; includes automation and two animation frames; not Core Web Vitals',samples:performanceSamples}},null,2))}
  assert.equal(errors.length,0,errors.join('\n'));
 }
 run().catch(error=>{console.error(error);process.exitCode=1});
}
