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
  '/platform/brand':{Revision:1,WebsiteUrl:'https://example.invalid/',Profile:{NameAr:'MathSuper',NameEn:'MathSuper',SupportEmail:'support@example.invalid',Phone:'+31 20 000 0000',ContactAddressAr:'عنوان اختباري',ContactAddressEn:'Fixture address',SocialLinks:[]}},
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
  '/users/current-grade-report':{TrackId:1,StageId:1,Track:{Id:1,NameAr:track.NameAr,NameEn:track.NameEn},ProblemsCount:142,Solved:7,CompletionPercent:4.9,Attempts:11,AccuracyPercent:72.7,Points:70,Categories:[{CategoryId:1,NameAr:topic.NameAr,NameEn:topic.NameEn,ProblemsCount:140,Solved:7,Mastered:5,MasteryPercent:3.6,Attempts:11,AccuracyPercent:72.7,Correct:8,Points:70},{CategoryId:2,NameAr:'فئة بدون محاولات',NameEn:'Unattempted topic',ProblemsCount:2,Solved:0,Mastered:0,MasteryPercent:0,Attempts:0,Correct:0,Points:0}],RecentAttempts:[{ProblemId:1,CategoryId:1,TitleAr:'احسب $2+2,MetricsScope:'CurrentTrack',HistoryScope:'SharedPracticeAndRecordedTrackAttempts',ProgressScope:'SharedStagePracticeCycle',TrackPracticeIsolationEnabled:false},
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
     page.on('console',message=>{if(message.type()==='error'&&/hydration|Hydration|server rendered|Minified React error #418/.test(message.text())){pageErrors.push(message.text());console.error('HYDRATION_CONSOLE',page.url(),message.text());}});
     const paths=role==='public'?['/','/login','/register','/stages','/contact','/premium','/about','/privacy','/forgot-password']:role==='Student'?['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/error-notebook','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings','/dashboard/upgrade']:['/admin','/admin/stages','/admin/users','/admin/supervisors','/admin/premium-codes','/admin/categories','/admin/problems','/admin/learning-tracks','/admin/editorial','/admin/analytics','/admin/engagement/students','/admin/activity','/admin/settings','/admin/notifications'];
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
       if(path==='/stages'){
        for(const stage of publicStages){
         const card=page.locator('a[href="/'+locale+'/stages/'+stage.Id+'"]').filter({has:page.getByRole('heading',{name:locale==='ar'?stage.NameAr:stage.NameEn,exact:true})});
         await card.waitFor({state:'visible',timeout:10000});
         assert.equal(await card.count(),1,'Each public stage must have one linked card');
         const tone=['cyan','orange','emerald','violet'][stage.Order-1];
         const stageText=await card.evaluate(el=>{const h=el.querySelector('h3'),a=el.querySelector('[data-stage-explore]');return {heading:h.className,action:a.className,inline:h.style.color||a.style.color,headingColor:getComputedStyle(h).color,actionColor:getComputedStyle(a).color};});
         for(const value of [stageText.heading,stageText.action]){assert(value.split(' ').includes('text-'+tone+'-700'));assert(value.split(' ').includes('dark:text-'+tone+'-300'));}
         assert.equal(stageText.inline,'','Theme-aware stage text must not be overridden by inline color');
         assert.equal(stageText.headingColor,stageText.actionColor,'Stage title and action must share the theme-aware tone');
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
        assert.equal(await page.locator('.home-impact-section').count(),0,'Public pages must not fall back to the legacy impact layout');
       }
       if(path==='/privacy'){
        const ledger=page.locator('[data-privacy-ledger]');
        assert.equal(await ledger.locator('article').count(),8);
        assert.equal(await ledger.locator('article h2').count(),8);
        assert.equal(await ledger.locator('a[href="/'+locale+'/contact"]').count(),1);
        assert(await ledger.locator('article').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Privacy text overflow');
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
       if(path==='/dashboard/analytics'){
        const grade=page.locator('[data-current-grade-report]');
        await grade.waitFor({timeout:15000});
        const gradeMetrics=grade.locator('[data-grade-metrics]');
        assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
        assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
        await grade.locator('summary').click();
        assert(await grade.getByText(locale==='ar'?'الإنجاز والإتقان من التدريب المشترك للمرحلة':'Completion and mastery use shared stage practice',{exact:false}).isVisible(),'Shared practice scope explanation missing');
        await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
        await page.locator('[data-report-view="advanced"]').click();
        const metrics=page.locator('[data-analytics-metrics]');
        await metrics.waitFor({timeout:15000});
        assert.equal(await metrics.locator(':scope > section').count(),5);
        assert(await metrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Analytics metric overflow');
        await page.getByRole('heading',{name:locale==='ar'?'مخطط المسائل المحلولة حسب الفئة':'Solved questions by topic',exact:true}).waitFor({timeout:10000});
        const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
        assert(await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).isVisible(),'Report topic label missing');
        const bar=chart.locator('.premium-report-chart-bar > div').first();
        assert.equal(await bar.evaluate(el=>el.style.width),'75%','Report chart must scale 6 solved against axis maximum 8');
        const accuracy=page.getByRole('heading',{name:locale==='ar'?'دقة جميع المحاولات':'Overall attempt accuracy',exact:true});
        assert(await accuracy.locator('../..').getByText('80%',{exact:true}).isVisible(),'Report accuracy must derive from 8 correct / 10 attempts');
        assert(await page.getByText('6 / 20',{exact:true}).first().isVisible(),'Report solved/total missing');
        // Verify actual visual order of numerator and denominator, not just textContent.
        for(const [value,count] of [['6 / 20',2],['5 / 20',1]]){
         const ratios=page.locator('bdi[dir="ltr"]').filter({hasText:new RegExp('^'+value+String.fromCharCode(36))});
         assert.equal(await ratios.count(),count,'All report ratios must be directionally isolated');
         for(const ratio of await ratios.all()){
          assert(await ratio.evaluate(el=>{const t=el.firstChild;const first=document.createRange();const last=document.createRange();first.setStart(t,0);first.setEnd(t,1);last.setStart(t,t.length-1);last.setEnd(t,t.length);return getComputedStyle(el).direction==='ltr'&&first.getBoundingClientRect().left<last.getBoundingClientRect().left;}),'Solved/mastered numerator must appear before denominator');
         }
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
        assert.equal(await comparison.locator('[data-plan-tier]').count(),2);
        assert.equal(await comparison.locator('[data-plan-tier="free"] li').count(),3);
        assert(await comparison.locator('[data-plan-tier="premium"] li').count()>=7);
        const premiumIcon=comparison.locator('[data-plan-tier="premium"] [data-plan-feature-icon="practice"]');
        assert.equal(await premiumIcon.evaluate(el=>getComputedStyle(el).color),scheme==='dark'?'rgb(255, 215, 0)':'rgb(128, 96, 0)','Premium icons match Flutter gold');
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
       }
       if(path==='/dashboard/favorites'){
        const collection=page.locator('[data-practice-collection="favorites"]');
        await collection.locator('article').first().waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),1);
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-collection.png',fullPage:true,animations:'disabled'});
        const response=page.waitForResponse(r=>r.url().endsWith('/api/users/favorite/toggle')&&r.request().method()==='POST');
        const remove=collection.locator('article [data-remove-favorite]');
        await remove.waitFor({state:'visible'});
        assert((await remove.innerText()).trim().length>0,'Favorite removal must have a visible label inside the card');
        await remove.click();
        assert.equal((await response).status(),200);
        await collection.locator('article').first().waitFor({state:'hidden',timeout:15000});
        assert.equal(favoriteRequests.length,1);
       }
       if(path==='/dashboard/error-notebook'){
        const collection=page.locator('[data-practice-collection="errors"]');
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),2);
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
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===2,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(await individual.count(),2,'Two initial solved cards');
        const reward=page.locator('.mw-points-chip').first();
        await reward.waitFor({state:'visible'});
        const colors=await reward.evaluate(el=>({text:getComputedStyle(el).color,icon:getComputedStyle(el.querySelector('.mw-reward-icon')).color,background:getComputedStyle(el).backgroundColor}));
        assert.equal(colors.text,scheme==='dark'?'rgb(255, 215, 0)':'rgb(146, 100, 0)');
        assert.equal(colors.icon,colors.text,'Reward number and star must share color');
        assert.equal(colors.background,'rgba(0, 0, 0, 0)','No reward chip background');
        await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>!b.disabled&&/Restart practice|إعادة التدريب/.test(b.textContent||'')));
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await individual.first().click();
        const dialog=page.getByRole('dialog');
        await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        assert.equal(restartRequests.length,0,'Cancel must never submit a reset');
        await individual.first().click();
        const singleResponse=page.waitForResponse(r=>r.url().endsWith('/api/users/practice/reset-solved')&&r.request().method()==='POST');
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        assert.equal((await singleResponse).status(),200);
        await dialog.waitFor({state:'hidden'});
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===1,locale==='ar'?'إعادة التدريب':'Restart practice');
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
       if(path==='/dashboard/daily-challenge'){
        const studio=page.locator('[data-competition-studio="challenge"]');
        const progress=studio.locator('[data-challenge-progress]');
        await progress.getByText('2 / 5',{exact:true}).waitFor({timeout:15000});
        assert.equal(await progress.locator('[data-current="true"]').count(),1);
        assert.equal(await studio.locator('a[href*="daily="]').getAttribute('href'),'/'+locale+'/dashboard/problems/203?daily=2026-12-01&stageId=1&step=2');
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
        assert(await setup.locator('select').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)),'Exam controls must retain touch targets');
        assert.equal(await setup.locator('select').last().inputValue(),'10');
        assert(await setup.getByText(locale==='ar'?'حد النجاح: 70%':'Pass threshold: 70%',{exact:true}).isVisible());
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
      assert.equal(columns,3,'Wide category grid must have three columns');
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
        for(const path of role==='public'?['/stages','/contact']:role==='Student'?['/dashboard/categories','/dashboard/analytics']:['/admin/users','/admin/supervisors','/admin/premium-codes']){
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
           const gradeMetrics=grade.locator('[data-grade-metrics]');
           assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
           assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
           const gradeSize=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
           assert(gradeSize.scroll<=gradeSize.width+2,'Grade report horizontal overflow');
           await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
           await page.locator('[data-report-view="advanced"]').click();
           const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
           await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).waitFor({timeout:15000});
           assert.equal(await chart.locator('.premium-report-chart-bar > div').first().evaluate(el=>el.style.width),'75%');
           const layout=await page.locator('[data-report-header]').evaluate(el=>{const heading=el.querySelector('h1').getBoundingClientRect();const actions=el.querySelector('[data-report-export-actions]').getBoundingClientRect();return {headingBottom:heading.bottom,actionsTop:actions.top};});
           if(width===768)assert(layout.actionsTop>=layout.headingBottom,'Tablet export controls must not squeeze report heading');
           if(width===768){
            const table=page.locator('.premium-report-table');
            const fit=await table.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
            assert(fit.scroll<=fit.client+2,'Tablet report table must fit without clipping points: '+JSON.stringify(fit));
            const points=await table.locator('tbody tr').first().locator('td').last().evaluate(el=>({value:el.textContent.trim(),left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,containerLeft:el.closest('.premium-report-table').getBoundingClientRect().left,containerRight:el.closest('.premium-report-table').getBoundingClientRect().right}));
            assert.equal(points.value,'60');
            assert(points.left>=points.containerLeft-2&&points.right<=points.containerRight+2,'Tablet points column is not entirely visible');
           }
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
   // Public redesign: actual app with isolated fixtures, not a mock screenshot.
   for(const [locale,scheme] of [['ar','light'],['ar','dark'],['en','light'],['en','dark']]){
    for(const width of [1440,1280,768,390,360,320]){
     const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1});
     const tag=['architecture',locale,scheme,width].join('-');
     try{
      await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      const page=await context.newPage();
      const pageErrors=[];
      page.on('pageerror',e=>pageErrors.push(e.message));
      const response=await page.goto(base+'/'+locale,{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const hero=page.locator('[data-architecture-hero]');
      await hero.locator('h1').waitFor();
      const join=hero.locator('a.mw-button-secondary');
      const fill=hero.locator('a.mw-button-primary');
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
      const response=await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const atlas=page.locator('[data-learning-atlas]');
      await atlas.waitFor({timeout:15000});
      const progress=atlas.getByRole('progressbar',{name:locale==='ar'?'إنجاز المرحلة':'Stage completion',exact:true});
      await progress.waitFor();
      assert.equal(await progress.getAttribute('aria-valuenow'),'30');
      await progress.getByText('30%',{exact:true}).waitFor();
      const metricBand=atlas.locator('[data-atlas-metrics]');
      await metricBand.getByText(locale==='ar'?'6 من 20':'6 of 20',{exact:true}).waitFor();
      await metricBand.getByText('60',{exact:true}).waitFor();
      await metricBand.getByText('8',{exact:true}).waitFor();
      assert.equal(await metricBand.locator(':scope > div').count(),3);
      if(width<=420){
        const cells=await metricBand.locator(':scope > div').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width};}));
        assert(cells.every((cell,i)=>i===0||Math.abs(cell.left-cells[0].left)<=1&&Math.abs(cell.width-cells[0].width)<=1&&cell.top>=cells[i-1].bottom-1),'Narrow metric ledger must stack without overlap');
      }
      assert(await metricBand.evaluate(el=>Array.from(el.children).every(cell=>cell.scrollWidth<=cell.clientWidth+1)),'Metric ribbon contains overflowing values');
      assert.equal(await atlas.locator('[data-atlas-continue]').getAttribute('href'),'/'+locale+'/dashboard/categories');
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
   // Production-only targeted hydration gate. Reproduce the failing viewport
   // using both fresh and reused documents. No retries may erase a failure.
   for(const scheme of ['dark','light']){
    const context=await browser.newContext({viewport:{width:430,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     for(let round=0;round<3;round++){
      const page=await context.newPage();
      const incidents=[];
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
,TitleEn:'Calculate $2+2,MetricsScope:'CurrentTrack',HistoryScope:'SharedPracticeAndRecordedTrackAttempts',ProgressScope:'SharedStagePracticeCycle',TrackPracticeIsolationEnabled:false},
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
     page.on('console',message=>{if(message.type()==='error'&&/hydration|Hydration|server rendered|Minified React error #418/.test(message.text())){pageErrors.push(message.text());console.error('HYDRATION_CONSOLE',page.url(),message.text());}});
     const paths=role==='public'?['/','/login','/register','/stages','/contact','/premium','/about','/privacy','/forgot-password']:role==='Student'?['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/error-notebook','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings','/dashboard/upgrade']:['/admin','/admin/stages','/admin/users','/admin/supervisors','/admin/premium-codes','/admin/categories','/admin/problems','/admin/learning-tracks','/admin/editorial','/admin/analytics','/admin/engagement/students','/admin/activity','/admin/settings','/admin/notifications'];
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
       if(path==='/stages'){
        for(const stage of publicStages){
         const card=page.locator('a[href="/'+locale+'/stages/'+stage.Id+'"]').filter({has:page.getByRole('heading',{name:locale==='ar'?stage.NameAr:stage.NameEn,exact:true})});
         await card.waitFor({state:'visible',timeout:10000});
         assert.equal(await card.count(),1,'Each public stage must have one linked card');
         const tone=['cyan','orange','emerald','violet'][stage.Order-1];
         const stageText=await card.evaluate(el=>{const h=el.querySelector('h3'),a=el.querySelector('[data-stage-explore]');return {heading:h.className,action:a.className,inline:h.style.color||a.style.color,headingColor:getComputedStyle(h).color,actionColor:getComputedStyle(a).color};});
         for(const value of [stageText.heading,stageText.action]){assert(value.split(' ').includes('text-'+tone+'-700'));assert(value.split(' ').includes('dark:text-'+tone+'-300'));}
         assert.equal(stageText.inline,'','Theme-aware stage text must not be overridden by inline color');
         assert.equal(stageText.headingColor,stageText.actionColor,'Stage title and action must share the theme-aware tone');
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
        assert.equal(await page.locator('.home-impact-section').count(),0,'Public pages must not fall back to the legacy impact layout');
       }
       if(path==='/privacy'){
        const ledger=page.locator('[data-privacy-ledger]');
        assert.equal(await ledger.locator('article').count(),8);
        assert.equal(await ledger.locator('article h2').count(),8);
        assert.equal(await ledger.locator('a[href="/'+locale+'/contact"]').count(),1);
        assert(await ledger.locator('article').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Privacy text overflow');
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
       if(path==='/dashboard/analytics'){
        const grade=page.locator('[data-current-grade-report]');
        await grade.waitFor({timeout:15000});
        const gradeMetrics=grade.locator('[data-grade-metrics]');
        assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
        assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
        await grade.locator('summary').click();
        assert(await grade.getByText(locale==='ar'?'الإنجاز والإتقان من التدريب المشترك للمرحلة':'Completion and mastery use shared stage practice',{exact:false}).isVisible(),'Shared practice scope explanation missing');
        await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
        await page.locator('[data-report-view="advanced"]').click();
        const metrics=page.locator('[data-analytics-metrics]');
        await metrics.waitFor({timeout:15000});
        assert.equal(await metrics.locator(':scope > section').count(),5);
        assert(await metrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Analytics metric overflow');
        await page.getByRole('heading',{name:locale==='ar'?'مخطط المسائل المحلولة حسب الفئة':'Solved questions by topic',exact:true}).waitFor({timeout:10000});
        const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
        assert(await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).isVisible(),'Report topic label missing');
        const bar=chart.locator('.premium-report-chart-bar > div').first();
        assert.equal(await bar.evaluate(el=>el.style.width),'75%','Report chart must scale 6 solved against axis maximum 8');
        const accuracy=page.getByRole('heading',{name:locale==='ar'?'دقة جميع المحاولات':'Overall attempt accuracy',exact:true});
        assert(await accuracy.locator('../..').getByText('80%',{exact:true}).isVisible(),'Report accuracy must derive from 8 correct / 10 attempts');
        assert(await page.getByText('6 / 20',{exact:true}).first().isVisible(),'Report solved/total missing');
        // Verify actual visual order of numerator and denominator, not just textContent.
        for(const [value,count] of [['6 / 20',2],['5 / 20',1]]){
         const ratios=page.locator('bdi[dir="ltr"]').filter({hasText:new RegExp('^'+value+String.fromCharCode(36))});
         assert.equal(await ratios.count(),count,'All report ratios must be directionally isolated');
         for(const ratio of await ratios.all()){
          assert(await ratio.evaluate(el=>{const t=el.firstChild;const first=document.createRange();const last=document.createRange();first.setStart(t,0);first.setEnd(t,1);last.setStart(t,t.length-1);last.setEnd(t,t.length);return getComputedStyle(el).direction==='ltr'&&first.getBoundingClientRect().left<last.getBoundingClientRect().left;}),'Solved/mastered numerator must appear before denominator');
         }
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
        assert.equal(await comparison.locator('[data-plan-tier]').count(),2);
        assert.equal(await comparison.locator('[data-plan-tier="free"] li').count(),3);
        assert(await comparison.locator('[data-plan-tier="premium"] li').count()>=7);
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
       }
       if(path==='/dashboard/favorites'){
        const collection=page.locator('[data-practice-collection="favorites"]');
        await collection.locator('article').first().waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),1);
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-collection.png',fullPage:true,animations:'disabled'});
        const response=page.waitForResponse(r=>r.url().endsWith('/api/users/favorite/toggle')&&r.request().method()==='POST');
        const remove=collection.locator('article [data-remove-favorite]');
        await remove.waitFor({state:'visible'});
        assert((await remove.innerText()).trim().length>0,'Favorite removal must have a visible label inside the card');
        await remove.click();
        assert.equal((await response).status(),200);
        await collection.locator('article').first().waitFor({state:'hidden',timeout:15000});
        assert.equal(favoriteRequests.length,1);
       }
       if(path==='/dashboard/error-notebook'){
        const collection=page.locator('[data-practice-collection="errors"]');
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),2);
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
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===2,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(await individual.count(),2,'Two initial solved cards');
        const reward=page.locator('.mw-points-chip').first();
        await reward.waitFor({state:'visible'});
        const colors=await reward.evaluate(el=>({text:getComputedStyle(el).color,icon:getComputedStyle(el.querySelector('.mw-reward-icon')).color,background:getComputedStyle(el).backgroundColor}));
        assert.equal(colors.text,scheme==='dark'?'rgb(255, 215, 0)':'rgb(146, 100, 0)');
        assert.equal(colors.icon,colors.text,'Reward number and star must share color');
        assert.equal(colors.background,'rgba(0, 0, 0, 0)','No reward chip background');
        await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>!b.disabled&&/Restart practice|إعادة التدريب/.test(b.textContent||'')));
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await individual.first().click();
        const dialog=page.getByRole('dialog');
        await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        assert.equal(restartRequests.length,0,'Cancel must never submit a reset');
        await individual.first().click();
        const singleResponse=page.waitForResponse(r=>r.url().endsWith('/api/users/practice/reset-solved')&&r.request().method()==='POST');
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        assert.equal((await singleResponse).status(),200);
        await dialog.waitFor({state:'hidden'});
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===1,locale==='ar'?'إعادة التدريب':'Restart practice');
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
       if(path==='/dashboard/daily-challenge'){
        const studio=page.locator('[data-competition-studio="challenge"]');
        const progress=studio.locator('[data-challenge-progress]');
        await progress.getByText('2 / 5',{exact:true}).waitFor({timeout:15000});
        assert.equal(await progress.locator('[data-current="true"]').count(),1);
        assert.equal(await studio.locator('a[href*="daily="]').getAttribute('href'),'/'+locale+'/dashboard/problems/203?daily=2026-12-01&stageId=1&step=2');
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
        assert(await setup.locator('select').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)),'Exam controls must retain touch targets');
        assert.equal(await setup.locator('select').last().inputValue(),'10');
        assert(await setup.getByText(locale==='ar'?'حد النجاح: 70%':'Pass threshold: 70%',{exact:true}).isVisible());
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
      assert.equal(columns,3,'Wide category grid must have three columns');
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
        for(const path of role==='public'?['/stages','/contact']:role==='Student'?['/dashboard/categories','/dashboard/analytics']:['/admin/users','/admin/supervisors','/admin/premium-codes']){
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
           const gradeMetrics=grade.locator('[data-grade-metrics]');
           assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
           assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
           const gradeSize=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
           assert(gradeSize.scroll<=gradeSize.width+2,'Grade report horizontal overflow');
           await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
           await page.locator('[data-report-view="advanced"]').click();
           const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
           await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).waitFor({timeout:15000});
           assert.equal(await chart.locator('.premium-report-chart-bar > div').first().evaluate(el=>el.style.width),'75%');
           const layout=await page.locator('[data-report-header]').evaluate(el=>{const heading=el.querySelector('h1').getBoundingClientRect();const actions=el.querySelector('[data-report-export-actions]').getBoundingClientRect();return {headingBottom:heading.bottom,actionsTop:actions.top};});
           if(width===768)assert(layout.actionsTop>=layout.headingBottom,'Tablet export controls must not squeeze report heading');
           if(width===768){
            const table=page.locator('.premium-report-table');
            const fit=await table.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
            assert(fit.scroll<=fit.client+2,'Tablet report table must fit without clipping points: '+JSON.stringify(fit));
            const points=await table.locator('tbody tr').first().locator('td').last().evaluate(el=>({value:el.textContent.trim(),left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,containerLeft:el.closest('.premium-report-table').getBoundingClientRect().left,containerRight:el.closest('.premium-report-table').getBoundingClientRect().right}));
            assert.equal(points.value,'60');
            assert(points.left>=points.containerLeft-2&&points.right<=points.containerRight+2,'Tablet points column is not entirely visible');
           }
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
   // Public redesign: actual app with isolated fixtures, not a mock screenshot.
   for(const [locale,scheme] of [['ar','light'],['ar','dark'],['en','light'],['en','dark']]){
    for(const width of [1440,1280,768,390,360,320]){
     const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1});
     const tag=['architecture',locale,scheme,width].join('-');
     try{
      await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      const page=await context.newPage();
      const pageErrors=[];
      page.on('pageerror',e=>pageErrors.push(e.message));
      const response=await page.goto(base+'/'+locale,{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const hero=page.locator('[data-architecture-hero]');
      await hero.locator('h1').waitFor();
      const join=hero.locator('a.mw-button-secondary');
      const fill=hero.locator('a.mw-button-primary');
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
      const response=await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const atlas=page.locator('[data-learning-atlas]');
      await atlas.waitFor({timeout:15000});
      const progress=atlas.getByRole('progressbar',{name:locale==='ar'?'إنجاز المرحلة':'Stage completion',exact:true});
      await progress.waitFor();
      assert.equal(await progress.getAttribute('aria-valuenow'),'30');
      await progress.getByText('30%',{exact:true}).waitFor();
      const metricBand=atlas.locator('[data-atlas-metrics]');
      await metricBand.getByText(locale==='ar'?'6 من 20':'6 of 20',{exact:true}).waitFor();
      await metricBand.getByText('60',{exact:true}).waitFor();
      await metricBand.getByText('8',{exact:true}).waitFor();
      assert.equal(await metricBand.locator(':scope > div').count(),3);
      if(width<=420){
        const cells=await metricBand.locator(':scope > div').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width};}));
        assert(cells.every((cell,i)=>i===0||Math.abs(cell.left-cells[0].left)<=1&&Math.abs(cell.width-cells[0].width)<=1&&cell.top>=cells[i-1].bottom-1),'Narrow metric ledger must stack without overlap');
      }
      assert(await metricBand.evaluate(el=>Array.from(el.children).every(cell=>cell.scrollWidth<=cell.clientWidth+1)),'Metric ribbon contains overflowing values');
      assert.equal(await atlas.locator('[data-atlas-continue]').getAttribute('href'),'/'+locale+'/dashboard/categories');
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
   // Production-only targeted hydration gate. Reproduce the failing viewport
   // using both fresh and reused documents. No retries may erase a failure.
   for(const scheme of ['dark','light']){
    const context=await browser.newContext({viewport:{width:430,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     for(let round=0;round<3;round++){
      const page=await context.newPage();
      const incidents=[];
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
,IsCorrect:true,PointsEarned:10,SubmittedAtUtc:'2026-12-01T10:00:00Z',Source:'shared-practice'}],MetricsScope:'CurrentTrack',HistoryScope:'SharedPracticeAndRecordedTrackAttempts',ProgressScope:'SharedStagePracticeCycle',TrackPracticeIsolationEnabled:false},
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
     page.on('console',message=>{if(message.type()==='error'&&/hydration|Hydration|server rendered|Minified React error #418/.test(message.text())){pageErrors.push(message.text());console.error('HYDRATION_CONSOLE',page.url(),message.text());}});
     const paths=role==='public'?['/','/login','/register','/stages','/contact','/premium','/about','/privacy','/forgot-password']:role==='Student'?['/dashboard','/dashboard/categories','/dashboard/categories/1/1','/dashboard/problems','/dashboard/favorites','/dashboard/solved','/dashboard/error-notebook','/dashboard/achievements','/dashboard/daily-challenge','/dashboard/exams','/dashboard/certificates','/dashboard/analytics','/dashboard/leaderboard','/dashboard/settings','/dashboard/upgrade']:['/admin','/admin/stages','/admin/users','/admin/supervisors','/admin/premium-codes','/admin/categories','/admin/problems','/admin/learning-tracks','/admin/editorial','/admin/analytics','/admin/engagement/students','/admin/activity','/admin/settings','/admin/notifications'];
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
       if(path==='/stages'){
        for(const stage of publicStages){
         const card=page.locator('a[href="/'+locale+'/stages/'+stage.Id+'"]').filter({has:page.getByRole('heading',{name:locale==='ar'?stage.NameAr:stage.NameEn,exact:true})});
         await card.waitFor({state:'visible',timeout:10000});
         assert.equal(await card.count(),1,'Each public stage must have one linked card');
         const tone=['cyan','orange','emerald','violet'][stage.Order-1];
         const stageText=await card.evaluate(el=>{const h=el.querySelector('h3'),a=el.querySelector('[data-stage-explore]');return {heading:h.className,action:a.className,inline:h.style.color||a.style.color,headingColor:getComputedStyle(h).color,actionColor:getComputedStyle(a).color};});
         for(const value of [stageText.heading,stageText.action]){assert(value.split(' ').includes('text-'+tone+'-700'));assert(value.split(' ').includes('dark:text-'+tone+'-300'));}
         assert.equal(stageText.inline,'','Theme-aware stage text must not be overridden by inline color');
         assert.equal(stageText.headingColor,stageText.actionColor,'Stage title and action must share the theme-aware tone');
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
        assert.equal(await page.locator('.home-impact-section').count(),0,'Public pages must not fall back to the legacy impact layout');
       }
       if(path==='/privacy'){
        const ledger=page.locator('[data-privacy-ledger]');
        assert.equal(await ledger.locator('article').count(),8);
        assert.equal(await ledger.locator('article h2').count(),8);
        assert.equal(await ledger.locator('a[href="/'+locale+'/contact"]').count(),1);
        assert(await ledger.locator('article').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Privacy text overflow');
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
       if(path==='/dashboard/analytics'){
        const grade=page.locator('[data-current-grade-report]');
        await grade.waitFor({timeout:15000});
        const gradeMetrics=grade.locator('[data-grade-metrics]');
        assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
        assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
        await grade.locator('summary').click();
        assert(await grade.getByText(locale==='ar'?'الإنجاز والإتقان من التدريب المشترك للمرحلة':'Completion and mastery use shared stage practice',{exact:false}).isVisible(),'Shared practice scope explanation missing');
        await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
        await page.locator('[data-report-view="advanced"]').click();
        const metrics=page.locator('[data-analytics-metrics]');
        await metrics.waitFor({timeout:15000});
        assert.equal(await metrics.locator(':scope > section').count(),5);
        assert(await metrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Analytics metric overflow');
        await page.getByRole('heading',{name:locale==='ar'?'مخطط المسائل المحلولة حسب الفئة':'Solved questions by topic',exact:true}).waitFor({timeout:10000});
        const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
        assert(await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).isVisible(),'Report topic label missing');
        const bar=chart.locator('.premium-report-chart-bar > div').first();
        assert.equal(await bar.evaluate(el=>el.style.width),'75%','Report chart must scale 6 solved against axis maximum 8');
        const accuracy=page.getByRole('heading',{name:locale==='ar'?'دقة جميع المحاولات':'Overall attempt accuracy',exact:true});
        assert(await accuracy.locator('../..').getByText('80%',{exact:true}).isVisible(),'Report accuracy must derive from 8 correct / 10 attempts');
        assert(await page.getByText('6 / 20',{exact:true}).first().isVisible(),'Report solved/total missing');
        // Verify actual visual order of numerator and denominator, not just textContent.
        for(const [value,count] of [['6 / 20',2],['5 / 20',1]]){
         const ratios=page.locator('bdi[dir="ltr"]').filter({hasText:new RegExp('^'+value+String.fromCharCode(36))});
         assert.equal(await ratios.count(),count,'All report ratios must be directionally isolated');
         for(const ratio of await ratios.all()){
          assert(await ratio.evaluate(el=>{const t=el.firstChild;const first=document.createRange();const last=document.createRange();first.setStart(t,0);first.setEnd(t,1);last.setStart(t,t.length-1);last.setEnd(t,t.length);return getComputedStyle(el).direction==='ltr'&&first.getBoundingClientRect().left<last.getBoundingClientRect().left;}),'Solved/mastered numerator must appear before denominator');
         }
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
        assert.equal(await comparison.locator('[data-plan-tier]').count(),2);
        assert.equal(await comparison.locator('[data-plan-tier="free"] li').count(),3);
        assert(await comparison.locator('[data-plan-tier="premium"] li').count()>=7);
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
       }
       if(path==='/dashboard/favorites'){
        const collection=page.locator('[data-practice-collection="favorites"]');
        await collection.locator('article').first().waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),1);
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-collection.png',fullPage:true,animations:'disabled'});
        const response=page.waitForResponse(r=>r.url().endsWith('/api/users/favorite/toggle')&&r.request().method()==='POST');
        const remove=collection.locator('article [data-remove-favorite]');
        await remove.waitFor({state:'visible'});
        assert((await remove.innerText()).trim().length>0,'Favorite removal must have a visible label inside the card');
        await remove.click();
        assert.equal((await response).status(),200);
        await collection.locator('article').first().waitFor({state:'hidden',timeout:15000});
        assert.equal(favoriteRequests.length,1);
       }
       if(path==='/dashboard/error-notebook'){
        const collection=page.locator('[data-practice-collection="errors"]');
        await collection.getByText('Fixture review 105',{exact:true}).waitFor({timeout:15000});
        assert.equal(await collection.locator('article').count(),2);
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
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===2,locale==='ar'?'إعادة التدريب':'Restart practice');
        assert.equal(await individual.count(),2,'Two initial solved cards');
        const reward=page.locator('.mw-points-chip').first();
        await reward.waitFor({state:'visible'});
        const colors=await reward.evaluate(el=>({text:getComputedStyle(el).color,icon:getComputedStyle(el.querySelector('.mw-reward-icon')).color,background:getComputedStyle(el).backgroundColor}));
        assert.equal(colors.text,scheme==='dark'?'rgb(255, 215, 0)':'rgb(146, 100, 0)');
        assert.equal(colors.icon,colors.text,'Reward number and star must share color');
        assert.equal(colors.background,'rgba(0, 0, 0, 0)','No reward chip background');
        await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>!b.disabled&&/Restart practice|إعادة التدريب/.test(b.textContent||'')));
        if(width===390)await page.screenshot({path:'mobile-browser-results/'+tag+'-pass.png',fullPage:true,animations:'disabled'});
        await individual.first().click();
        const dialog=page.getByRole('dialog');
        await dialog.getByRole('button',{name:locale==='ar'?'إلغاء':'Cancel',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        assert.equal(restartRequests.length,0,'Cancel must never submit a reset');
        await individual.first().click();
        const singleResponse=page.waitForResponse(r=>r.url().endsWith('/api/users/practice/reset-solved')&&r.request().method()==='POST');
        await dialog.getByRole('button',{name:locale==='ar'?'تأكيد':'Confirm',exact:true}).click();
        assert.equal((await singleResponse).status(),200);
        await dialog.waitFor({state:'hidden'});
        await page.waitForFunction(text=>Array.from(document.querySelectorAll('button')).filter(b=>b.textContent?.trim()===text).length===1,locale==='ar'?'إعادة التدريب':'Restart practice');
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
       if(path==='/dashboard/daily-challenge'){
        const studio=page.locator('[data-competition-studio="challenge"]');
        const progress=studio.locator('[data-challenge-progress]');
        await progress.getByText('2 / 5',{exact:true}).waitFor({timeout:15000});
        assert.equal(await progress.locator('[data-current="true"]').count(),1);
        assert.equal(await studio.locator('a[href*="daily="]').getAttribute('href'),'/'+locale+'/dashboard/problems/203?daily=2026-12-01&stageId=1&step=2');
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
        assert(await setup.locator('select').evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)),'Exam controls must retain touch targets');
        assert.equal(await setup.locator('select').last().inputValue(),'10');
        assert(await setup.getByText(locale==='ar'?'حد النجاح: 70%':'Pass threshold: 70%',{exact:true}).isVisible());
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
      assert.equal(columns,3,'Wide category grid must have three columns');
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
        for(const path of role==='public'?['/stages','/contact']:role==='Student'?['/dashboard/categories','/dashboard/analytics']:['/admin/users','/admin/supervisors','/admin/premium-codes']){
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
           const gradeMetrics=grade.locator('[data-grade-metrics]');
           assert.deepEqual(await gradeMetrics.locator('strong').allTextContents(),['7 / 142','4.9%','11','72.7%','70']);
        assert.equal(await grade.locator('tbody tr').filter({hasText:locale==='ar'?'فئة بدون محاولات':'Unattempted topic'}).locator('td').nth(4).innerText(),'—','Omitted null accuracy must remain unknown');
        assert.equal(await grade.locator('time').count(),1,'Recent attempts must render with populated API data');
           assert(await gradeMetrics.locator(':scope > section').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1)),'Grade report metric overflow');
           const gradeSize=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
           assert(gradeSize.scroll<=gradeSize.width+2,'Grade report horizontal overflow');
           await page.screenshot({path:'mobile-browser-results/'+tag+'-current-grade.png',fullPage:true,animations:'disabled'});
           await page.locator('[data-report-view="advanced"]').click();
           const chart=page.getByLabel(locale==='ar'?'مخطط عدد المسائل المحلولة في الفئات':'Bar chart of solved questions by topic',{exact:true});
           await chart.getByText(locale==='ar'?topic.NameAr:topic.NameEn,{exact:true}).waitFor({timeout:15000});
           assert.equal(await chart.locator('.premium-report-chart-bar > div').first().evaluate(el=>el.style.width),'75%');
           const layout=await page.locator('[data-report-header]').evaluate(el=>{const heading=el.querySelector('h1').getBoundingClientRect();const actions=el.querySelector('[data-report-export-actions]').getBoundingClientRect();return {headingBottom:heading.bottom,actionsTop:actions.top};});
           if(width===768)assert(layout.actionsTop>=layout.headingBottom,'Tablet export controls must not squeeze report heading');
           if(width===768){
            const table=page.locator('.premium-report-table');
            const fit=await table.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
            assert(fit.scroll<=fit.client+2,'Tablet report table must fit without clipping points: '+JSON.stringify(fit));
            const points=await table.locator('tbody tr').first().locator('td').last().evaluate(el=>({value:el.textContent.trim(),left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,containerLeft:el.closest('.premium-report-table').getBoundingClientRect().left,containerRight:el.closest('.premium-report-table').getBoundingClientRect().right}));
            assert.equal(points.value,'60');
            assert(points.left>=points.containerLeft-2&&points.right<=points.containerRight+2,'Tablet points column is not entirely visible');
           }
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
   // Public redesign: actual app with isolated fixtures, not a mock screenshot.
   for(const [locale,scheme] of [['ar','light'],['ar','dark'],['en','light'],['en','dark']]){
    for(const width of [1440,1280,768,390,360,320]){
     const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce',deviceScaleFactor:1});
     const tag=['architecture',locale,scheme,width].join('-');
     try{
      await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
      const page=await context.newPage();
      const pageErrors=[];
      page.on('pageerror',e=>pageErrors.push(e.message));
      const response=await page.goto(base+'/'+locale,{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const hero=page.locator('[data-architecture-hero]');
      await hero.locator('h1').waitFor();
      const join=hero.locator('a.mw-button-secondary');
      const fill=hero.locator('a.mw-button-primary');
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
      const response=await page.goto(base+'/'+locale+'/dashboard',{waitUntil:'domcontentloaded'});
      assert(response?.ok(),'HTTP '+response?.status());
      const atlas=page.locator('[data-learning-atlas]');
      await atlas.waitFor({timeout:15000});
      const progress=atlas.getByRole('progressbar',{name:locale==='ar'?'إنجاز المرحلة':'Stage completion',exact:true});
      await progress.waitFor();
      assert.equal(await progress.getAttribute('aria-valuenow'),'30');
      await progress.getByText('30%',{exact:true}).waitFor();
      const metricBand=atlas.locator('[data-atlas-metrics]');
      await metricBand.getByText(locale==='ar'?'6 من 20':'6 of 20',{exact:true}).waitFor();
      await metricBand.getByText('60',{exact:true}).waitFor();
      await metricBand.getByText('8',{exact:true}).waitFor();
      assert.equal(await metricBand.locator(':scope > div').count(),3);
      if(width<=420){
        const cells=await metricBand.locator(':scope > div').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width};}));
        assert(cells.every((cell,i)=>i===0||Math.abs(cell.left-cells[0].left)<=1&&Math.abs(cell.width-cells[0].width)<=1&&cell.top>=cells[i-1].bottom-1),'Narrow metric ledger must stack without overlap');
      }
      assert(await metricBand.evaluate(el=>Array.from(el.children).every(cell=>cell.scrollWidth<=cell.clientWidth+1)),'Metric ribbon contains overflowing values');
      assert.equal(await atlas.locator('[data-atlas-continue]').getAttribute('href'),'/'+locale+'/dashboard/categories');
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
   // Production-only targeted hydration gate. Reproduce the failing viewport
   // using both fresh and reused documents. No retries may erase a failure.
   for(const scheme of ['dark','light']){
    const context=await browser.newContext({viewport:{width:430,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:scheme});
    try{
     await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
     for(let round=0;round<3;round++){
      const page=await context.newPage();
      const incidents=[];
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
