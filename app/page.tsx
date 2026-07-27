"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive, ArrowLeft, BookOpen, Check, ChevronRight, Clock3, Fingerprint,
  GitBranch, Home, LockKeyhole, MapPin, Menu, Search, ShieldCheck, Target,
  Sparkles, UserRound, Users, X, Zap,
} from "lucide-react";
import { CASES, fetchCases, type CaseFile, type Evidence } from "../lib/cases";

type Screen = "home" | "cases" | "detail" | "play" | "result" | "studio";
type Tab = "scene" | "evidence" | "people" | "timeline" | "deduction";

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "scene", label: "Hiện trường", icon: MapPin },
  { id: "evidence", label: "Chứng cứ", icon: Fingerprint },
  { id: "people", label: "Nhân vật", icon: Users },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "deduction", label: "Suy luận", icon: GitBranch },
];

export default function HomePage() {
  const aiStudioEnabled = process.env.NEXT_PUBLIC_AI_STUDIO_ENABLED === "true";
  const { data: cases = CASES } = useQuery({ queryKey: ["cases"], queryFn: () => fetchCases() });
  const [screen, setScreen] = useState<Screen>("home");
  const [selectedCase, setSelectedCase] = useState(CASES[0]);
  const [tab, setTab] = useState<Tab>("scene");
  const [found, setFound] = useState<string[]>(() => {
    if (typeof window === "undefined") return ["ev-01", "ev-02", "ev-03"];
    const saved = localStorage.getItem(`caseverse:save:${CASES[0].id}`);
    return saved ? JSON.parse(saved) as string[] : ["ev-01", "ev-02", "ev-03"];
  });
  const [selectedEvidence, setSelectedEvidence] = useState<Evidence | null>(null);
  const [collectedEvidence, setCollectedEvidence] = useState<Evidence | null>(null);
  const [accused, setAccused] = useState<string | null>(null);
  const [mobileNav, setMobileNav] = useState(false);

  const progress = Math.round((found.length / selectedCase.evidence.length) * 100);
  useEffect(() => {
    localStorage.setItem(`caseverse:save:${selectedCase.id}`, JSON.stringify(found));
  }, [found, selectedCase.id]);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!collectedEvidence) return;
    const timer = window.setTimeout(() => setCollectedEvidence(null), 4800);
    return () => window.clearTimeout(timer);
  }, [collectedEvidence]);
  const visibleEvidence = useMemo(
    () => selectedCase.evidence.filter((e) => found.includes(e.id)),
    [found, selectedCase],
  );

  function openCase(item: CaseFile) {
    setSelectedCase(item);
    setCollectedEvidence(null);
    const saved = localStorage.getItem(`caseverse:save:${item.id}`);
    setFound(saved ? JSON.parse(saved) as string[] : ["ev-01", "ev-02", "ev-03"]);
    setScreen("detail");
  }

  function startCase() {
    setTab("scene");
    setScreen("play");
  }

  function findEvidence(id: string) {
    const evidence = selectedCase.evidence.find((item) => item.id === id);
    if (!evidence) return;
    if (found.includes(id)) {
      setSelectedEvidence(evidence);
      return;
    }
    setFound((old) => [...old, id]);
    setCollectedEvidence(evidence);
  }

  return (
    <main className="app-shell">
      <AnimatePresence mode="wait">
        {screen === "home" && <Landing key="landing" cases={cases} onStart={() => setScreen("cases")} onStudio={() => setScreen("studio")} aiStudioEnabled={aiStudioEnabled} />}
        {screen === "cases" && <CaseLibrary key="cases" cases={cases} onBack={() => setScreen("home")} onOpen={openCase} />}
        {screen === "studio" && aiStudioEnabled && <CaseStudio key="studio" onBack={() => setScreen("home")} onPreview={(file) => {
          setSelectedCase(file);
          setFound(file.evidence.filter((item) => !item.hidden).map((item) => item.id));
          setTab("scene");
          setScreen("play");
        }} />}
        {screen === "detail" && <CaseDetail key="detail" file={selectedCase} onBack={() => setScreen("cases")} onStart={startCase} />}
        {screen === "play" && (
          <motion.section key="play" className="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <header className="game-topbar">
              <button className="icon-button" onClick={() => setScreen("detail")} aria-label="Quay lại"><ArrowLeft size={19} /></button>
              <div className="game-title"><span>HỒ SƠ {selectedCase.code}</span><strong>{selectedCase.title}</strong></div>
              <div className="case-progress"><span>{found.length}/{selectedCase.evidence.length} chứng cứ</span><div><i style={{ width: `${progress}%` }} /></div></div>
              <button className="icon-button mobile-only" onClick={() => setMobileNav(true)} aria-label="Mở điều hướng"><Menu size={20} /></button>
            </header>
            <aside className={`game-nav ${mobileNav ? "is-open" : ""}`}>
              <div className="nav-brand"><ShieldCheck /><span>CASEVERSE</span><button className="mobile-only" onClick={() => setMobileNav(false)} aria-label="Đóng điều hướng"><X /></button></div>
              <p>ĐIỀU TRA</p>
              {tabs.map((item) => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setMobileNav(false); }}><item.icon size={18} /><span>{item.label}</span>{item.id === "evidence" && <em>{found.length}</em>}</button>)}
              <div className="nav-spacer" />
              <button className="save-button"><Archive size={18} /> Lưu tiến độ <span>Đã lưu</span></button>
              <button className="accuse-button" onClick={() => setTab("deduction")}><Target size={18} /> Kết luận vụ án</button>
            </aside>
            <section className="game-content">
              <GameContent tab={tab} file={selectedCase} found={found} visible={visibleEvidence} onFind={findEvidence} onEvidence={setSelectedEvidence} accused={accused} onAccuse={setAccused} onSubmit={() => setScreen("result")} />
            </section>
          </motion.section>
        )}
        {screen === "result" && <Result key="result" file={selectedCase} correct={accused === selectedCase.murdererId} found={found.length} onReplay={() => { setAccused(null); startCase(); }} onCases={() => setScreen("cases")} />}
      </AnimatePresence>
      <AnimatePresence>
        {collectedEvidence && (
          <EvidenceCollected
            item={collectedEvidence}
            onClose={() => setCollectedEvidence(null)}
            onInspect={() => {
              setSelectedEvidence(collectedEvidence);
              setCollectedEvidence(null);
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{selectedEvidence && <EvidenceModal item={selectedEvidence} onClose={() => setSelectedEvidence(null)} />}</AnimatePresence>
    </main>
  );
}

function Landing({ cases, onStart, onStudio, aiStudioEnabled }: { cases:CaseFile[]; onStart: () => void; onStudio:()=>void; aiStudioEnabled:boolean }) {
  const evidenceCount = cases.reduce((total, item) => total + item.evidence.length, 0);
  return <motion.section className="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
    <nav className="landing-nav"><div className="logo-mark"><Fingerprint /></div><strong>CASEVERSE</strong><div className="landing-links"><a href="#cases">Hồ sơ vụ án</a><a href="#how">Cách chơi</a><a href="#about">Về nền tảng</a></div><button className="login-button"><UserRound size={16} /> Khách điều tra</button></nav>
    <div className="hero-grid">
      <div className="hero-copy"><span className="eyebrow"><i /> NỀN TẢNG ĐIỀU TRA TƯƠNG TÁC</span><h1>Mỗi dấu vết.<br /><em>Một sự thật.</em></h1><p>Bước vào những hồ sơ chưa có lời giải. Thu thập chứng cứ, thẩm vấn nhân vật và kết nối sự thật trước khi quá muộn.</p><div className="hero-actions"><button className="primary" onClick={onStart}>MỞ HỒ SƠ ĐẦU TIÊN <ChevronRight /></button><button className="secondary" onClick={onStart}><BookOpen /> XEM DANH SÁCH VỤ ÁN</button>{aiStudioEnabled&&<button className="studio-button" onClick={onStudio}><Sparkles /> AI CASE STUDIO</button>}</div><div className="trust-row"><span><b>{String(cases.length).padStart(2,"0")}</b> VỤ ÁN</span><span><b>{evidenceCount}</b> CHỨNG CỨ</span><span><b>100%</b> DATA-DRIVEN</span></div></div>
      <div className="case-hero" aria-label="Hồ sơ nổi bật"><div className="red-thread t1" /><div className="red-thread t2" /><div className="paper case-cover"><small>HỒ SƠ MẬT · CV-001</small><Fingerprint className="cover-print" /><h3>TIẾNG CHUÔNG<br />LÚC 0 GIỜ</h3><span className="stamp">CHƯA PHÁ ÁN</span><footer><b>ĐỘ KHÓ: TRUNG BÌNH</b><span>60–90 PHÚT</span></footer></div><div className="paper note">“Không ai nghe thấy tiếng chuông.<br />Nhưng tất cả đều nhìn đồng hồ.”</div><div className="pin p1" /><div className="pin p2" /></div>
    </div>
    <section className="how" id="how"><span className="section-kicker">QUY TRÌNH ĐIỀU TRA</span><h2>Bạn sẽ phá án như thế nào?</h2><div className="steps">{[[Search,"Khám nghiệm","Quan sát hiện trường, tìm những chi tiết bất thường."],[Users,"Thẩm vấn","Đặt câu hỏi và phát hiện mâu thuẫn trong lời khai."],[GitBranch,"Kết nối","Xây dựng timeline, nối chứng cứ với nghi phạm."],[Target,"Kết luận","Chỉ ra hung thủ và chứng minh động cơ, thủ pháp."]].map(([Icon,title,desc],i) => { const I=Icon as typeof Search; return <article key={String(title)}><span>0{i+1}</span><I /><h3>{String(title)}</h3><p>{String(desc)}</p></article>})}</div></section>
  </motion.section>;
}

function CaseLibrary({ cases, onBack, onOpen }: { cases:CaseFile[]; onBack: () => void; onOpen: (c: CaseFile) => void }) {
  return <motion.section className="library page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><PageHeader onBack={onBack} eyebrow="KHO LƯU TRỮ TRUNG ƯƠNG" title="Hồ sơ vụ án" subtitle="Chọn một hồ sơ để bắt đầu điều tra. Tiến độ được lưu tự động trên thiết bị này." /><div className="filterbar"><button className="active">Tất cả <span>{cases.length}</span></button><button>Chưa bắt đầu <span>{Math.max(0,cases.length-1)}</span></button><button>Đang điều tra <span>1</span></button><button>Đã phá án <span>0</span></button><div className="searchbox"><Search size={16} /><input placeholder="Tìm hồ sơ..." /></div></div><div className="case-grid">{cases.map((file, idx) => <article className="case-card" key={file.id} onClick={() => onOpen(file)}><div className={`case-art art-${idx % 3}`}><span>{file.code}</span><Fingerprint /><i className="stamp">{idx === 0 ? "ĐANG ĐIỀU TRA" : "NIÊM PHONG"}</i></div><div className="case-card-body"><div className="case-meta"><span>{file.difficulty}</span><span><Clock3 size={13} /> {file.estimatedTime} phút</span></div><h2>{file.title}</h2><p>{file.description}</p><div className="tag-row">{file.tags.map(t => <span key={t}>{t}</span>)}</div><footer>{idx === 0 ? <><div className="mini-progress"><i style={{width:"18%"}} /></div><b>TIẾP TỤC ĐIỀU TRA <ChevronRight size={17} /></b></> : <b>MỞ HỒ SƠ <ChevronRight size={17} /></b>}</footer></div></article>)}</div></motion.section>;
}

type StudioJob = {
  id:string;
  status:"QUEUED"|"RUNNING"|"COMPLETED"|"FAILED";
  stage:string;
  progress:number;
  draftId?:string;
  error?:string;
  validation?:{valid:boolean;issues:Array<{severity:string;code:string;message:string}>;metrics:Record<string,number>};
  telemetry:{provider:string;model:string;estimatedCostUsd:number};
};

type StudioDraft = {
  id:string;
  revision:number;
  package:CaseFile;
  validation:NonNullable<StudioJob["validation"]>;
  publishedAt?:string;
};

function CaseStudio({onBack,onPreview}:{onBack:()=>void;onPreview:(file:CaseFile)=>void}) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  const queryClient = useQueryClient();
  const [brief,setBrief] = useState({title:"",theme:"mất tích trên đảo",setting:"trạm nghiên cứu ngoài khơi",tone:"maritime noir",difficulty:"MEDIUM",estimatedTime:75,twist:"mốc thời gian được tạo bởi tín hiệu tự động",constraints:"single murderer, no supernatural solution"});
  const [job,setJob] = useState<StudioJob|null>(null);
  const [draft,setDraft] = useState<StudioDraft|null>(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(()=>{
    if(!job || job.status==="COMPLETED" || job.status==="FAILED") return;
    const timer=window.setInterval(async()=>{
      try{
        const response=await fetch(`${apiUrl}/case-generations/${job.id}`);
        if(!response.ok) throw new Error(`API ${response.status}`);
        const next=await response.json() as StudioJob;
        setJob(next);
        if(next.status==="COMPLETED"&&next.draftId){
          const draftResponse=await fetch(`${apiUrl}/case-drafts/${next.draftId}`);
          if(draftResponse.ok) setDraft(await draftResponse.json() as StudioDraft);
        }
      }catch(cause){
        setError(cause instanceof Error?cause.message:"Không thể đọc tiến độ generation.");
      }
    },350);
    return()=>window.clearInterval(timer);
  },[apiUrl,job]);

  async function generate(event:FormEvent){
    event.preventDefault();
    setBusy(true);setError("");setDraft(null);
    try{
      const response=await fetch(`${apiUrl}/case-generations`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...brief,title:brief.title.trim()||undefined,estimatedTime:Number(brief.estimatedTime),constraints:brief.constraints.split(",").map(item=>item.trim()).filter(Boolean)})});
      if(!response.ok) throw new Error(`Case Studio API trả về ${response.status}. Hãy chạy apps/api ở cổng 4000.`);
      setJob(await response.json() as StudioJob);
    }catch(cause){setError(cause instanceof Error?cause.message:"Không thể tạo vụ án.");}
    finally{setBusy(false);}
  }

  async function draftAction(action:"validate"|"repair"|"publish"){
    if(!draft) return;
    setBusy(true);setError("");
    try{
      const response=await fetch(`${apiUrl}/case-drafts/${draft.id}/${action}`,{method:"POST"});
      if(!response.ok) throw new Error(`Không thể ${action} draft (${response.status}).`);
      const payload=await response.json();
      if(action==="publish") {
        setDraft(current=>current?{...current,package:payload as CaseFile,publishedAt:new Date().toISOString()}:current);
        await queryClient.invalidateQueries({queryKey:["cases"]});
      }
      else setDraft(payload as StudioDraft);
    }catch(cause){setError(cause instanceof Error?cause.message:"Case Studio action failed.");}
    finally{setBusy(false);}
  }

  async function saveDraft(){
    if(!draft) return;
    setBusy(true);setError("");
    try{
      const response=await fetch(`${apiUrl}/case-drafts/${draft.id}`,{
        method:"PATCH",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({package:draft.package}),
      });
      if(!response.ok) throw new Error(`Không thể lưu revision (${response.status}).`);
      setDraft(await response.json() as StudioDraft);
    }catch(cause){setError(cause instanceof Error?cause.message:"Không thể lưu draft.");}
    finally{setBusy(false);}
  }

  return (
    <motion.section className="studio page" initial={{opacity:0}} animate={{opacity:1}}>
      <PageHeader onBack={onBack} eyebrow="MVP2 · AUTHORING PIPELINE" title="AI Case Studio" subtitle="AI tạo bản nháp có cấu trúc. Validator và người biên tập quyết định vụ án có được xuất bản hay không."/>
      <div className="studio-layout">
        <form className="studio-form paper" onSubmit={generate}>
          <div className="studio-form-head"><Sparkles/><div><small>CASE GENERATION BRIEF</small><h2>Khởi tạo bí ẩn mới</h2></div></div>
          <label>Tên vụ án<input value={brief.title} onChange={event=>setBrief({...brief,title:event.target.value})} placeholder="Để trống để AI đề xuất"/></label>
          <div className="studio-fields">
            <label>Chủ đề<input required value={brief.theme} onChange={event=>setBrief({...brief,theme:event.target.value})}/></label>
            <label>Bối cảnh<input required value={brief.setting} onChange={event=>setBrief({...brief,setting:event.target.value})}/></label>
            <label>Tone<input required value={brief.tone} onChange={event=>setBrief({...brief,tone:event.target.value})}/></label>
            <label>Độ khó<select value={brief.difficulty} onChange={event=>setBrief({...brief,difficulty:event.target.value})}><option value="EASY">Dễ</option><option value="MEDIUM">Trung bình</option><option value="HARD">Khó</option><option value="EXPERT">Chuyên gia</option></select></label>
            <label>Thời lượng<input type="number" min="20" max="240" value={brief.estimatedTime} onChange={event=>setBrief({...brief,estimatedTime:Number(event.target.value)})}/></label>
            <label className="span-2">Twist<input required value={brief.twist} onChange={event=>setBrief({...brief,twist:event.target.value})}/></label>
          </div>
          <label>Ràng buộc<textarea value={brief.constraints} onChange={event=>setBrief({...brief,constraints:event.target.value})}/><small>Phân tách bằng dấu phẩy.</small></label>
          <button className="primary wide" disabled={busy||Boolean(job&&job.status==="RUNNING")}><Sparkles/>{busy?"ĐANG GỬI...":"TẠO CASE PACKAGE"}</button>
          <p className="studio-provider">Không cấu hình LLM sẽ dùng deterministic provider để phát triển và test; khi có endpoint, adapter sẽ sinh JSON có cấu trúc mà không đổi Game Engine.</p>
        </form>
        <aside className="studio-output">
          {!job&&<div className="studio-empty"><Fingerprint/><h3>Chưa có generation job</h3><p>Điền brief để tạo một vụ án gồm nhân vật, timeline, chứng cứ, rules và endings.</p></div>}
          {job&&<div className="job-card"><div className="job-head"><span>GENERATION JOB</span><b className={`job-status ${job.status.toLowerCase()}`}>{job.status}</b></div><h3>{job.stage}</h3><div className="job-progress"><i style={{width:`${job.progress}%`}}/></div><p>{job.progress}% · Pipeline nhiều giai đoạn</p>{job.error&&<div className="studio-error">{job.error}</div>}</div>}
          {error&&<div className="studio-error">{error}</div>}
          {draft&&(
            <div className="draft-card paper">
              <span>DRAFT · REVISION {draft.revision}</span>
              <label className="draft-field">TÊN VỤ ÁN<input value={draft.package.title} disabled={Boolean(draft.publishedAt)} onChange={event=>setDraft({...draft,package:{...draft.package,title:event.target.value}})}/></label>
              <label className="draft-field">MÔ TẢ<textarea value={draft.package.description} disabled={Boolean(draft.publishedAt)} onChange={event=>setDraft({...draft,package:{...draft.package,description:event.target.value}})}/></label>
              <div className="draft-metrics"><b>{draft.package.characters.length}<small>NHÂN VẬT</small></b><b>{draft.package.evidence.length}<small>CHỨNG CỨ</small></b><b>{draft.package.rules.length}<small>RULES</small></b></div>
              <div className={`validation-badge ${draft.validation.valid?"valid":"invalid"}`}>{draft.validation.valid?<Check/>:<X/>}<span><b>{draft.validation.valid?"VALIDATION PASSED":"CẦN SỬA"}</b><small>{draft.validation.issues.length} issues</small></span></div>
              {draft.validation.issues.slice(0,4).map(issue=><p className="validation-issue" key={`${issue.code}-${issue.message}`}><b>{issue.code}</b>{issue.message}</p>)}
              <div className="studio-actions">
                <button onClick={saveDraft} disabled={busy||Boolean(draft.publishedAt)}>LƯU REVISION</button>
                <button onClick={()=>draftAction("validate")} disabled={busy}>VALIDATE</button>
                <button onClick={()=>draftAction("repair")} disabled={busy||Boolean(draft.publishedAt)}>REPAIR</button>
                <button onClick={()=>onPreview(draft.package)} disabled={busy}>PLAYTEST</button>
                <button className="primary" onClick={()=>draftAction("publish")} disabled={busy||!draft.validation.valid||Boolean(draft.publishedAt)}>{draft.publishedAt?"ĐÃ PUBLISH":"PUBLISH"}</button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </motion.section>
  );
}

function PageHeader({ onBack, eyebrow, title, subtitle }: { onBack:()=>void; eyebrow:string; title:string; subtitle:string }) { return <header className="page-header"><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Trang trước</button><span>{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></header> }

function CaseDetail({ file, onBack, onStart }: { file: CaseFile; onBack:()=>void; onStart:()=>void }) {
  return <motion.section className="detail page case-opening" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><div className="case-opening-wash" /><PageHeader onBack={onBack} eyebrow={`HỒ SƠ ${file.code} · PHÂN LOẠI: MẬT`} title={file.title} subtitle={file.description} /><div className="detail-grid"><motion.article className="brief paper" initial={{opacity:0,x:-34,rotate:-1.8}} animate={{opacity:1,x:0,rotate:-.35}} transition={{type:"spring",stiffness:130,damping:18}}><span className="brief-tab">CASE FILE · {file.code}</span><div className="brief-scan" /><div className="brief-head"><Fingerprint /><div><small>BẢN TÓM TẮT VỤ ÁN</small><h2>Thông tin ban đầu</h2></div></div><p className="dropcap">{file.story.intro}</p><blockquote>“{file.story.crime}”</blockquote><h3>NHIỆM VỤ CỦA BẠN</h3><p>{file.story.goal}</p><div className="brief-stats"><span><Clock3 /> <b>{file.estimatedTime} phút</b><small>THỜI GIAN ƯỚC TÍNH</small></span><span><Zap /><b>{file.difficulty}</b><small>ĐỘ KHÓ</small></span><span><Users /><b>1 người</b><small>CHẾ ĐỘ CHƠI</small></span></div></motion.article><motion.aside className="start-panel" initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{delay:.18,duration:.38}}><div className="classification"><LockKeyhole /><span>NỘI DUNG ĐƯỢC NIÊM PHONG</span><p>Thông tin nhân vật và chứng cứ sẽ được mở khi bắt đầu điều tra.</p></div><button className="primary wide" onClick={onStart}>BẮT ĐẦU ĐIỀU TRA <ChevronRight /></button><p className="autosave"><Check /> Tiến độ được lưu tự động</p><div className="case-facts"><h3>THÔNG TIN HỒ SƠ</h3><p><span>Tác giả</span><b>{file.author}</b></p><p><span>Phiên bản</span><b>{file.version}</b></p><p><span>Bối cảnh</span><b>{file.theme}</b></p><p><span>Kết thúc</span><b>{file.endings.length} khả năng</b></p></div></motion.aside></div></motion.section>;
}

function GameContent({ tab, file, found, visible, onFind, onEvidence, accused, onAccuse, onSubmit }: { tab:Tab; file:CaseFile; found:string[]; visible:Evidence[]; onFind:(id:string)=>void; onEvidence:(e:Evidence)=>void; accused:string|null; onAccuse:(id:string)=>void; onSubmit:()=>void }) {
  if (tab === "scene") return <div className="content-wrap"><SectionTitle kicker="ĐỊA ĐIỂM 01" title={file.locations[0].name} desc={file.locations[0].description} /><div className="scene-board"><div className="scene-visual"><InvestigationRoomScene /><EvidenceHotspot className="h1" id="ev-04" label="Kiểm tra đồng hồ" found={found} onFind={onFind} /><EvidenceHotspot className="h2" id="ev-05" label="Kiểm tra bàn" found={found} onFind={onFind} /><EvidenceHotspot className="h3" id="ev-06" label="Kiểm tra cửa sổ" found={found} onFind={onFind} /></div><aside className="location-notes"><h3>GHI CHÚ HIỆN TRƯỜNG</h3><p>Chạm vào các điểm đánh dấu để khám nghiệm. Một số dấu vết chỉ xuất hiện sau khi điều kiện được mở.</p><div><span className="pulse" /> {Math.max(0, 6-found.length)} điểm chưa kiểm tra</div><h3>ĐỊA ĐIỂM KẾT NỐI</h3>{file.locations.slice(1).map((l,i)=><button key={l.name} className={i>0?"locked":""}><MapPin />{l.name}{i>0&&<LockKeyhole />}</button>)}</aside></div></div>;
  if (tab === "evidence") return <div className="content-wrap"><SectionTitle kicker="KHO VẬT CHỨNG" title="Chứng cứ đã thu thập" desc="Kiểm tra từng vật chứng. Những chi tiết quan trọng có thể mở khóa câu hỏi mới." /><motion.div className="evidence-grid" initial="hidden" animate="show" variants={{hidden:{opacity:0},show:{opacity:1,transition:{staggerChildren:.055}}}}>{visible.map((e,i)=><motion.button variants={{hidden:{opacity:0,y:16,rotate:-.6},show:{opacity:1,y:0,rotate:0}}} transition={{duration:.28}} className="evidence-card" key={e.id} onClick={()=>onEvidence(e)}><span className="evidence-no">#{String(i+1).padStart(2,"0")}</span><div className="evidence-icon"><Fingerprint /></div><small>{e.type} · {e.location}</small><h3>{e.title}</h3><p>{e.description}</p><footer><span className={`importance ${e.importance}`}>{e.importance}</span><span className="open-file">MỞ HỒ SƠ <ChevronRight /></span></footer></motion.button>)}{Array.from({length:Math.max(0,file.evidence.length-visible.length)}).slice(0,3).map((_,i)=><div className="evidence-card locked-card" key={i}><LockKeyhole/><span>CHƯA PHÁT HIỆN</span></div>)}</motion.div></div>;
  if (tab === "people") return <div className="content-wrap"><SectionTitle kicker="HỒ SƠ NHÂN SỰ" title="Nhân vật liên quan" desc="Mỗi người đều có một phần sự thật. Không phải ai cũng sẵn sàng nói ra." /><div className="people-grid">{file.characters.map((p,i)=><article className="person-card" key={p.id}><div className={`portrait portrait-${i}`}><SuspectSketch index={i} name={p.name} /></div><div><small>{p.occupation} · {p.age} TUỔI</small><h3>{p.name}</h3><p>{p.relationship}</p><button>THẨM VẤN <ChevronRight /></button></div></article>)}</div></div>;
  if (tab === "timeline") return <div className="content-wrap"><SectionTitle kicker="TÁI DỰNG DIỄN BIẾN" title="Timeline vụ án" desc="So sánh lời khai với sự kiện đã xác minh để tìm ra khoảng trống." /><div className="timeline">{file.timeline.map((t,i)=><article key={t.time}><time>{t.time}</time><i /><div><small>{t.location}</small><h3>{t.actor}</h3><p>{t.action}</p>{i===2&&<span className="conflict">MÂU THUẪN LỜI KHAI</span>}</div></article>)}</div></div>;
  return <div className="content-wrap deduction"><SectionTitle kicker="BẢNG SUY LUẬN" title="Đưa ra kết luận" desc="Chọn nghi phạm bạn tin là hung thủ. Hãy chắc rằng chuỗi chứng cứ đã đủ thuyết phục." /><div className="deduction-grid"><section className="suspect-list"><h3>01 — CHỌN NGHI PHẠM</h3>{file.characters.map((p,i)=><button key={p.id} className={accused===p.id?"selected":""} onClick={()=>onAccuse(p.id)}><span className={`avatar avatar-${i}`}><SuspectSketch index={i} name={p.name} compact /></span><div><b>{p.name}</b><small>{p.occupation}</small></div>{accused===p.id&&<Check/>}</button>)}</section><section className="theory"><h3>02 — LẬP LUẬN</h3><div className="theory-card"><span>ĐỘNG CƠ</span><p>{accused ? "Che giấu bí mật có thể phá hủy danh tiếng và sự nghiệp." : "Chọn nghi phạm để bắt đầu xây dựng giả thuyết."}</p></div><div className="theory-card"><span>CHỨNG CỨ CHÍNH</span><div className="evidence-chips">{visible.slice(0,3).map(e=><i key={e.id}>{e.title}</i>)}</div></div><button className="primary wide" disabled={!accused} onClick={onSubmit}>NIÊM PHONG KẾT LUẬN <Target /></button><small className="warning">Kết luận không thể thay đổi sau khi gửi.</small></section></div></div>;
}

function SuspectSketch({ index, name, compact = false }: { index:number; name:string; compact?:boolean }) {
  const variant = [1, 0, 2, 3, 4, 5][index % 6];
  return (
    <svg className={`suspect-sketch suspect-sketch-${variant} ${compact ? "is-compact" : ""}`} viewBox="0 0 120 150" role="img" aria-label={`Chân dung phác thảo của ${name}`} data-suspect-sketch={variant}>
      <path className="sketch-grid" d="M12 0V150M108 0V150M0 22H120M0 128H120" />
      <path className="sketch-shoulders" d="M14 150C16 123 31 112 48 108H72C91 112 104 124 107 150Z" />
      <path className="sketch-neck" d="M48 92V113L60 124L73 113V91" />
      <path className="sketch-ear" d="M36 57C27 54 28 72 38 74M83 57C93 54 92 72 82 74" />
      <path className="sketch-face" d={variant === 2 ? "M38 39Q59 25 82 40L80 73Q77 98 60 105Q42 98 39 74Z" : variant === 4 ? "M36 42Q59 23 84 42L81 77Q77 101 60 107Q41 99 38 76Z" : "M37 40Q60 24 83 41L81 76Q77 100 60 106Q42 100 38 76Z"} />

      {variant === 0 && <><path className="sketch-hair" d="M34 58Q29 31 48 23Q72 13 88 38L83 55Q79 37 64 35Q46 34 38 52Z" /><path className="sketch-hair-line" d="M44 31Q59 20 78 32M39 43Q56 29 80 40" /><path className="sketch-moustache" d="M47 83Q55 76 60 83Q66 76 74 83Q68 91 60 87Q52 91 47 83Z" /><path className="sketch-clothes" d="M32 119L51 150M88 119L69 150M49 111L60 124L72 111L68 150H52Z" /></>}
      {variant === 1 && <><path className="sketch-hair" d="M32 82Q23 44 36 27Q51 10 72 20Q94 28 89 65L84 94L78 75L81 42Q65 34 47 39L40 80Z" /><path className="sketch-hair-line" d="M39 33Q59 18 80 32M32 53Q27 79 35 101M87 50Q93 75 85 101" /><circle className="sketch-jewelry" cx="34" cy="76" r="4" /><circle className="sketch-jewelry" cx="86" cy="76" r="4" /><path className="sketch-clothes" d="M26 127Q42 114 48 111L60 124L73 111Q91 118 97 132M48 111Q60 139 73 111" /></>}
      {variant === 2 && <><path className="sketch-hair" d="M35 48Q35 25 55 20Q76 18 86 38L82 49Q68 38 58 39Q46 38 38 50Z" /><path className="sketch-hair-line" d="M39 32L47 42M48 25L55 39M59 22L65 38M70 24L75 41M80 30L82 45" /><path className="sketch-glasses" d="M40 61Q48 56 57 61V70Q48 74 40 68ZM63 61Q72 56 80 61V68Q72 74 63 70ZM57 64H63" /><path className="sketch-clothes" d="M25 132L48 110L60 124L73 110L96 132M51 115L45 130M69 115L75 130" /></>}
      {variant === 3 && <><path className="sketch-hair" d="M34 61Q27 36 42 23Q58 9 77 22Q92 33 86 61L81 76L79 43Q59 34 40 44L39 78Z" /><circle className="sketch-hair" cx="84" cy="29" r="15" /><path className="sketch-hair-line" d="M40 34Q58 21 80 36M76 21Q88 13 94 28" /><path className="sketch-clothes" d="M22 139Q33 117 49 111L60 124L72 111Q90 119 99 139M46 114Q60 133 75 114" /><path className="sketch-scarf" d="M49 111L57 143L68 124L72 111L61 124Z" /></>}
      {variant === 4 && <><path className="sketch-hair" d="M33 57Q25 35 42 22Q55 12 64 22Q79 12 90 38L84 58Q80 39 69 42Q59 33 49 41Q39 41 37 60Z" /><path className="sketch-hair-line" d="M34 39Q44 28 54 35Q62 24 72 34Q82 29 86 44" /><path className="sketch-beard" d="M40 72Q42 103 60 111Q79 102 81 72L75 86L69 101H51L44 86Z" /><path className="sketch-clothes" d="M24 136Q33 118 48 111L60 124L72 111Q91 118 99 136M45 113L39 139M75 113L82 139" /></>}
      {variant === 5 && <><path className="sketch-hair" d="M34 64Q26 39 39 25Q53 10 76 23Q94 34 85 67L78 52L77 38Q59 46 39 43L40 69Z" /><path className="sketch-hair-line" d="M38 29Q57 38 80 27M41 43Q60 49 78 38M83 42L88 55" /><path className="sketch-glasses" d="M40 61Q48 57 56 61V69Q48 73 40 68ZM64 61Q72 57 80 61V68Q72 73 64 69ZM56 64H64" /><path className="sketch-clothes" d="M24 139Q34 118 48 111L60 124L73 111Q91 118 98 139M41 119Q60 144 80 119" /></>}

      <path className="sketch-brows" d="M43 55Q49 51 55 55M65 55Q72 51 78 55" />
      <path className="sketch-eyes" d="M44 63Q49 59 54 63Q49 67 44 63ZM66 63Q72 59 77 63Q72 67 66 63Z" />
      <circle className="sketch-pupils" cx="49" cy="63" r="1.5" /><circle className="sketch-pupils" cx="72" cy="63" r="1.5" />
      <path className="sketch-features" d="M60 64L57 77L62 79M51 90Q60 95 69 90" />
      {!compact && <><path className="sketch-measure" d="M5 32H14M5 52H11M5 72H14M5 92H11M5 112H14" /><text className="sketch-id" x="114" y="142" textAnchor="end">SUBJ. {String(index + 1).padStart(2, "0")}</text></>}
    </svg>
  );
}

function InvestigationRoomScene() {
  return (
    <svg className="investigation-room" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="scene-title scene-description">
      <title id="scene-title">Phòng làm việc tại hiện trường lúc nửa đêm</title>
      <desc id="scene-description">Một căn phòng 2D với cửa sổ, đồng hồ, kệ sách, bàn gỗ, ghế, đèn bàn và các hồ sơ điều tra.</desc>
      <defs>
        <linearGradient id="wall-paint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#485a61" />
          <stop offset="1" stopColor="#34464d" />
        </linearGradient>
        <linearGradient id="floor-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6f5140" />
          <stop offset="1" stopColor="#443229" />
        </linearGradient>
        <linearGradient id="desk-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8e6245" />
          <stop offset="1" stopColor="#65432f" />
        </linearGradient>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffd983" stopOpacity=".48" />
          <stop offset="1" stopColor="#ffd983" stopOpacity="0" />
        </radialGradient>
        <filter id="scene-shadow" x="-25%" y="-25%" width="150%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#10191d" floodOpacity=".42" />
        </filter>
      </defs>

      <rect width="960" height="410" fill="url(#wall-paint)" />
      <path d="M0 410H960V600H0Z" fill="url(#floor-wood)" />
      <path d="M0 410H960" stroke="#b19a7e" strokeWidth="12" />
      <path d="M0 474H960M0 542H960M135 410L95 600M325 410L307 600M520 410L528 600M715 410L750 600M890 410L945 600" stroke="#8c6953" strokeWidth="2" opacity=".5" />

      <g data-object="window" filter="url(#scene-shadow)">
        <rect x="112" y="62" width="244" height="252" rx="3" fill="#bfad8c" />
        <rect x="126" y="76" width="216" height="224" fill="#132b3c" />
        <circle cx="300" cy="113" r="24" fill="#e9ddae" />
        <path d="M126 242L176 199L211 226L257 166L309 219L342 196V300H126Z" fill="#213e4c" />
        <path d="M145 263V230H171V263M264 263V215H295V263M302 263V239H328V263" fill="#182f3b" />
        <path d="M234 76V300M126 187H342" stroke="#a99778" strokeWidth="10" />
        <rect x="228" y="182" width="12" height="19" rx="4" fill="#d4bd8a" />
        <path d="M102 52H366" stroke="#322b26" strokeWidth="10" strokeLinecap="round" />
        <path d="M116 55C83 112 89 244 116 321L161 305C137 220 145 128 167 57Z" fill="#784d4b" />
        <path d="M352 55C384 117 380 251 350 321L309 303C333 214 326 125 306 57Z" fill="#784d4b" />
        <path d="M112 71L141 69M105 122L143 118M104 177L141 171M106 235L146 228M358 72L328 69M363 124L326 118M364 180L327 172M363 238L324 228" stroke="#9a6661" strokeWidth="4" opacity=".7" />
      </g>

      <g data-object="clock" transform="translate(774 68)" filter="url(#scene-shadow)">
        <circle cx="66" cy="66" r="60" fill="#5e4433" stroke="#a98456" strokeWidth="7" />
        <circle cx="66" cy="66" r="49" fill="#eee4cb" stroke="#c4ad86" strokeWidth="3" />
        <g stroke="#4a4037" strokeWidth="3">
          <path d="M66 21V30M66 102V111M21 66H30M102 66H111" />
          <path d="M43 26L47 34M89 98L93 106M26 43L34 47M98 89L106 93M89 26L85 34M47 98L43 106M26 89L34 85M98 43L106 47" strokeWidth="2" />
          <path d="M66 66L61 35M66 66L78 73" strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="66" cy="66" r="5" fill="#a52e32" />
        <text x="66" y="95" textAnchor="middle" fill="#75624d" fontSize="12" fontFamily="Georgia, serif">00:07</text>
      </g>

      <g data-object="shelf" filter="url(#scene-shadow)">
        <rect x="18" y="276" width="126" height="212" rx="3" fill="#47372f" />
        <rect x="29" y="289" width="104" height="187" fill="#26363b" />
        <path d="M29 350H133M29 414H133" stroke="#74523d" strokeWidth="9" />
        <g>
          <rect x="38" y="304" width="14" height="41" fill="#9d5147" /><rect x="54" y="297" width="18" height="48" fill="#c09b5d" />
          <rect x="75" y="308" width="12" height="37" fill="#526f72" /><rect x="90" y="301" width="25" height="44" fill="#797151" />
          <rect x="38" y="368" width="20" height="40" fill="#6e4b4c" /><rect x="61" y="362" width="13" height="46" fill="#aa7b4b" />
          <rect x="78" y="373" width="35" height="35" fill="#405b64" /><path d="M86 387H105" stroke="#aeb8aa" strokeWidth="3" />
          <rect x="39" y="431" width="84" height="34" rx="2" fill="#9c7b57" /><path d="M54 443H108" stroke="#d5c39f" strokeWidth="3" />
        </g>
      </g>

      <ellipse cx="590" cy="476" rx="344" ry="164" fill="url(#lamp-glow)" />
      <path d="M248 493C372 448 689 444 871 489L824 582H292Z" fill="#273b40" opacity=".8" />
      <path d="M302 503C434 475 689 476 817 506M319 538C461 517 669 518 799 540" fill="none" stroke="#6e6760" strokeWidth="4" opacity=".38" />

      <g data-object="desk" filter="url(#scene-shadow)">
        <rect x="324" y="343" width="520" height="31" rx="4" fill="url(#desk-wood)" stroke="#4c3427" strokeWidth="4" />
        <rect x="344" y="374" width="480" height="118" fill="#654532" />
        <rect x="362" y="388" width="130" height="84" rx="2" fill="#765039" stroke="#4b3328" strokeWidth="3" />
        <path d="M362 421H492M362 449H492" stroke="#4b3328" strokeWidth="3" />
        <circle cx="477" cy="405" r="4" fill="#c3a164" /><circle cx="477" cy="435" r="4" fill="#c3a164" /><circle cx="477" cy="461" r="4" fill="#c3a164" />
        <rect x="512" y="387" width="292" height="85" rx="2" fill="#62432f" stroke="#4b3328" strokeWidth="3" />
        <rect x="338" y="486" width="25" height="99" fill="#4b3429" /><rect x="805" y="486" width="25" height="99" fill="#4b3429" />
      </g>

      <g data-object="evidence-files" transform="rotate(-2 570 333)">
        <rect x="467" y="310" width="188" height="34" rx="2" fill="#d6c49e" />
        <path d="M467 319H528L539 310H655V341H467Z" fill="#b88b57" />
        <rect x="489" y="318" width="134" height="3" fill="#755d45" opacity=".7" />
        <rect x="500" y="326" width="109" height="3" fill="#755d45" opacity=".55" />
        <rect x="548" y="313" width="55" height="12" fill="#ece2ca" />
        <text x="575" y="322" textAnchor="middle" fill="#7e302f" fontSize="8" fontWeight="700">CASE FILE</text>
      </g>

      <g data-object="lamp" filter="url(#scene-shadow)">
        <ellipse cx="726" cy="340" rx="61" ry="12" fill="#d7ad60" />
        <path d="M726 339L708 254L758 196" fill="none" stroke="#ac8a4d" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="709" cy="254" r="10" fill="#d3b16b" />
        <path d="M724 184H796L778 230H738Z" fill="#d6aa52" stroke="#755d38" strokeWidth="4" />
        <path d="M743 229H773" stroke="#ffdf8c" strokeWidth="7" strokeLinecap="round" />
      </g>

      <g data-object="cup" filter="url(#scene-shadow)">
        <ellipse cx="683" cy="330" rx="35" ry="8" fill="#cfc1a2" />
        <path d="M660 292H699L695 328H665Z" fill="#e7ddc6" stroke="#9d927c" strokeWidth="3" />
        <path d="M699 301C720 298 719 322 698 318" fill="none" stroke="#d7cbb1" strokeWidth="7" />
        <ellipse cx="680" cy="293" rx="18" ry="5" fill="#4d3326" />
        <path d="M675 283C666 273 683 267 676 255M689 282C681 271 698 265 691 253" fill="none" stroke="#d8d5c4" strokeWidth="3" opacity=".55" />
      </g>

      <g data-object="desk-tools">
        <path d="M405 327L451 319" stroke="#24363b" strokeWidth="6" strokeLinecap="round" />
        <path d="M449 319L459 317" stroke="#c7a15b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="764" cy="316" r="17" fill="none" stroke="#b59a67" strokeWidth="5" />
        <path d="M776 328L797 348" stroke="#b59a67" strokeWidth="7" strokeLinecap="round" />
        <circle cx="384" cy="320" r="8" fill="none" stroke="#c4a25e" strokeWidth="4" /><circle cx="399" cy="316" r="8" fill="none" stroke="#c4a25e" strokeWidth="4" />
        <path d="M389 326L413 341M403 323L421 333" stroke="#c4a25e" strokeWidth="4" strokeLinecap="round" />
      </g>

      <g data-object="chair" filter="url(#scene-shadow)">
        <path d="M546 416C546 386 570 374 604 374H634C667 374 691 389 691 418V497H546Z" fill="#3e4e4f" stroke="#253334" strokeWidth="5" />
        <rect x="531" y="457" width="176" height="43" rx="16" fill="#506060" stroke="#253334" strokeWidth="5" />
        <path d="M555 499L537 576M683 499L702 576M619 499V563M590 563H648" stroke="#293738" strokeWidth="10" strokeLinecap="round" />
      </g>

      <g data-object="door">
        <rect x="875" y="218" width="85" height="197" fill="#26373d" stroke="#b19a7e" strokeWidth="8" />
        <rect x="887" y="232" width="60" height="75" fill="#32464d" stroke="#52656a" strokeWidth="3" />
        <circle cx="895" cy="329" r="6" fill="#d0ad69" />
      </g>
    </svg>
  );
}

function SectionTitle({kicker,title,desc}:{kicker:string;title:string;desc:string}) { return <header className="section-title"><span>{kicker}</span><h1>{title}</h1><p>{desc}</p></header> }

function EvidenceHotspot({ className, id, label, found, onFind }: { className:string; id:string; label:string; found:string[]; onFind:(id:string)=>void }) {
  const collected = found.includes(id);
  return <button className={`hotspot ${className} ${collected ? "is-found" : ""}`} onClick={() => onFind(id)} aria-label={collected ? `Xem hồ sơ: ${label}` : label}><span>{collected ? <Check size={15} /> : "+"}</span><em>{collected ? "Mở hồ sơ chứng cứ" : label}</em></button>;
}

function EvidenceCollected({ item, onClose, onInspect }: { item:Evidence; onClose:()=>void; onInspect:()=>void }) {
  return <motion.aside className="evidence-collected" role="status" aria-live="polite" initial={{opacity:0,x:42,y:12,rotate:1.5}} animate={{opacity:1,x:0,y:0,rotate:-.4}} exit={{opacity:0,x:32,scale:.96}} transition={{type:"spring",stiffness:220,damping:22}}><button className="collected-close" onClick={onClose} aria-label="Đóng thông báo"><X size={16}/></button><div className="collection-mark"><Fingerprint /><span><Check /></span></div><div className="collection-copy"><small>VẬT CHỨNG MỚI · {item.id.toUpperCase()}</small><h3>{item.title}</h3><p>{item.location} · {item.type}</p><button onClick={onInspect}>XEM HỒ SƠ <ChevronRight size={15}/></button></div><div className="collection-progress" /></motion.aside>;
}

function EvidenceModal({ item, onClose }: { item:Evidence; onClose:()=>void }) { return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}><motion.article className="evidence-modal paper" initial={{opacity:0,y:55,rotate:-2.2,scale:.96}} animate={{opacity:1,y:0,rotate:-.35,scale:1}} exit={{opacity:0,y:32,rotate:1.5,scale:.97}} transition={{type:"spring",stiffness:150,damping:19}} onClick={e=>e.stopPropagation()}><div className="evidence-scan" /><span className="evidence-file-tab">EVIDENCE · {item.id.toUpperCase()}</span><button className="modal-close" onClick={onClose} aria-label="Đóng hồ sơ"><X /></button><small>VẬT CHỨNG {item.id.toUpperCase()} · {item.type}</small><div className="modal-object"><Fingerprint /><motion.span className="classified-stamp" initial={{opacity:0,scale:1.7,rotate:-14}} animate={{opacity:1,scale:1,rotate:-7}} transition={{delay:.28,type:"spring",stiffness:210,damping:16}}>ĐÃ PHÂN LOẠI</motion.span></div><motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:.16}}><h2>{item.title}</h2><p>{item.description}</p><blockquote>{item.detail}</blockquote><footer><span>TÌM THẤY TẠI</span><b>{item.location}</b></footer></motion.div></motion.article></motion.div> }

function Result({file,correct,found,onReplay,onCases}:{file:CaseFile;correct:boolean;found:number;onReplay:()=>void;onCases:()=>void}) { const ending=correct?file.endings[0]:file.endings[1]; return <motion.section className={`result ${correct?"good":"bad"}`} initial={{opacity:0}} animate={{opacity:1}}><div className="result-file paper"><span className="result-kicker">HỒ SƠ {file.code} · ĐÃ KHÉP LẠI</span><div className="result-seal">{correct?<ShieldCheck/>:<X/>}<b>{correct?"PHÁ ÁN THÀNH CÔNG":"KẾT LUẬN SAI"}</b></div><h1>{ending.title}</h1><p>{ending.description}</p><div className="score"><span><b>{correct?850:320}</b>ĐIỂM ĐIỀU TRA</span><span><b>{found}/{file.evidence.length}</b>CHỨNG CỨ</span><span><b>{correct?"A":"C"}</b>XẾP HẠNG</span></div><div className="result-actions"><button className="secondary" onClick={onReplay}>ĐIỀU TRA LẠI</button><button className="primary" onClick={onCases}>HỒ SƠ TIẾP THEO <ChevronRight/></button></div></div></motion.section> }
