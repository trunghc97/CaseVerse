"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive, ArrowLeft, BookOpen, Check, ChevronRight, Clock3, Fingerprint,
  GitBranch, Home, LockKeyhole, MapPin, Menu, Search, ShieldCheck, Target,
  UserRound, Users, X, Zap,
} from "lucide-react";
import { CASES, type CaseFile, type Evidence } from "../lib/cases";

type Screen = "home" | "cases" | "detail" | "play" | "result";
type Tab = "scene" | "evidence" | "people" | "timeline" | "deduction";

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "scene", label: "Hiện trường", icon: MapPin },
  { id: "evidence", label: "Chứng cứ", icon: Fingerprint },
  { id: "people", label: "Nhân vật", icon: Users },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "deduction", label: "Suy luận", icon: GitBranch },
];

export default function HomePage() {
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
        {screen === "home" && <Landing key="landing" onStart={() => setScreen("cases")} />}
        {screen === "cases" && <CaseLibrary key="cases" onBack={() => setScreen("home")} onOpen={openCase} />}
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
              <div className="nav-brand"><ShieldCheck /><span>CASEVERSE</span><button className="mobile-only" onClick={() => setMobileNav(false)}><X /></button></div>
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

function Landing({ onStart }: { onStart: () => void }) {
  const evidenceCount = CASES.reduce((total, item) => total + item.evidence.length, 0);
  return <motion.section className="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
    <nav className="landing-nav"><div className="logo-mark"><Fingerprint /></div><strong>CASEVERSE</strong><div className="landing-links"><a href="#cases">Hồ sơ vụ án</a><a href="#how">Cách chơi</a><a href="#about">Về nền tảng</a></div><button className="login-button"><UserRound size={16} /> Khách điều tra</button></nav>
    <div className="hero-grid">
      <div className="hero-copy"><span className="eyebrow"><i /> NỀN TẢNG ĐIỀU TRA TƯƠNG TÁC</span><h1>Mỗi dấu vết.<br /><em>Một sự thật.</em></h1><p>Bước vào những hồ sơ chưa có lời giải. Thu thập chứng cứ, thẩm vấn nhân vật và kết nối sự thật trước khi quá muộn.</p><div className="hero-actions"><button className="primary" onClick={onStart}>MỞ HỒ SƠ ĐẦU TIÊN <ChevronRight /></button><button className="secondary" onClick={onStart}><BookOpen /> XEM DANH SÁCH VỤ ÁN</button></div><div className="trust-row"><span><b>{String(CASES.length).padStart(2,"0")}</b> VỤ ÁN</span><span><b>{evidenceCount}</b> CHỨNG CỨ</span><span><b>100%</b> DATA-DRIVEN</span></div></div>
      <div className="case-hero" aria-label="Hồ sơ nổi bật"><div className="red-thread t1" /><div className="red-thread t2" /><div className="paper case-cover"><small>HỒ SƠ MẬT · CV-001</small><Fingerprint className="cover-print" /><h3>TIẾNG CHUÔNG<br />LÚC 0 GIỜ</h3><span className="stamp">CHƯA PHÁ ÁN</span><footer><b>ĐỘ KHÓ: TRUNG BÌNH</b><span>60–90 PHÚT</span></footer></div><div className="paper note">“Không ai nghe thấy tiếng chuông.<br />Nhưng tất cả đều nhìn đồng hồ.”</div><div className="pin p1" /><div className="pin p2" /></div>
    </div>
    <section className="how" id="how"><span className="section-kicker">QUY TRÌNH ĐIỀU TRA</span><h2>Bạn sẽ phá án như thế nào?</h2><div className="steps">{[[Search,"Khám nghiệm","Quan sát hiện trường, tìm những chi tiết bất thường."],[Users,"Thẩm vấn","Đặt câu hỏi và phát hiện mâu thuẫn trong lời khai."],[GitBranch,"Kết nối","Xây dựng timeline, nối chứng cứ với nghi phạm."],[Target,"Kết luận","Chỉ ra hung thủ và chứng minh động cơ, thủ pháp."]].map(([Icon,title,desc],i) => { const I=Icon as typeof Search; return <article key={String(title)}><span>0{i+1}</span><I /><h3>{String(title)}</h3><p>{String(desc)}</p></article>})}</div></section>
  </motion.section>;
}

function CaseLibrary({ onBack, onOpen }: { onBack: () => void; onOpen: (c: CaseFile) => void }) {
  return <motion.section className="library page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><PageHeader onBack={onBack} eyebrow="KHO LƯU TRỮ TRUNG ƯƠNG" title="Hồ sơ vụ án" subtitle="Chọn một hồ sơ để bắt đầu điều tra. Tiến độ được lưu tự động trên thiết bị này." /><div className="filterbar"><button className="active">Tất cả <span>{CASES.length}</span></button><button>Chưa bắt đầu <span>{Math.max(0,CASES.length-1)}</span></button><button>Đang điều tra <span>1</span></button><button>Đã phá án <span>0</span></button><div className="searchbox"><Search size={16} /><input placeholder="Tìm hồ sơ..." /></div></div><div className="case-grid">{CASES.map((file, idx) => <article className="case-card" key={file.id} onClick={() => onOpen(file)}><div className={`case-art art-${idx % 3}`}><span>{file.code}</span><Fingerprint /><i className="stamp">{idx === 0 ? "ĐANG ĐIỀU TRA" : "NIÊM PHONG"}</i></div><div className="case-card-body"><div className="case-meta"><span>{file.difficulty}</span><span><Clock3 size={13} /> {file.estimatedTime} phút</span></div><h2>{file.title}</h2><p>{file.description}</p><div className="tag-row">{file.tags.map(t => <span key={t}>{t}</span>)}</div><footer>{idx === 0 ? <><div className="mini-progress"><i style={{width:"18%"}} /></div><b>TIẾP TỤC ĐIỀU TRA <ChevronRight size={17} /></b></> : <b>MỞ HỒ SƠ <ChevronRight size={17} /></b>}</footer></div></article>)}</div></motion.section>;
}

function PageHeader({ onBack, eyebrow, title, subtitle }: { onBack:()=>void; eyebrow:string; title:string; subtitle:string }) { return <header className="page-header"><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Trang trước</button><span>{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></header> }

function CaseDetail({ file, onBack, onStart }: { file: CaseFile; onBack:()=>void; onStart:()=>void }) {
  return <motion.section className="detail page case-opening" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><div className="case-opening-wash" /><PageHeader onBack={onBack} eyebrow={`HỒ SƠ ${file.code} · PHÂN LOẠI: MẬT`} title={file.title} subtitle={file.description} /><div className="detail-grid"><motion.article className="brief paper" initial={{opacity:0,x:-34,rotate:-1.8}} animate={{opacity:1,x:0,rotate:-.35}} transition={{type:"spring",stiffness:130,damping:18}}><span className="brief-tab">CASE FILE · {file.code}</span><div className="brief-scan" /><div className="brief-head"><Fingerprint /><div><small>BẢN TÓM TẮT VỤ ÁN</small><h2>Thông tin ban đầu</h2></div></div><p className="dropcap">{file.story.intro}</p><blockquote>“{file.story.crime}”</blockquote><h3>NHIỆM VỤ CỦA BẠN</h3><p>{file.story.goal}</p><div className="brief-stats"><span><Clock3 /> <b>{file.estimatedTime} phút</b><small>THỜI GIAN ƯỚC TÍNH</small></span><span><Zap /><b>{file.difficulty}</b><small>ĐỘ KHÓ</small></span><span><Users /><b>1 người</b><small>CHẾ ĐỘ CHƠI</small></span></div></motion.article><motion.aside className="start-panel" initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{delay:.18,duration:.38}}><div className="classification"><LockKeyhole /><span>NỘI DUNG ĐƯỢC NIÊM PHONG</span><p>Thông tin nhân vật và chứng cứ sẽ được mở khi bắt đầu điều tra.</p></div><button className="primary wide" onClick={onStart}>BẮT ĐẦU ĐIỀU TRA <ChevronRight /></button><p className="autosave"><Check /> Tiến độ được lưu tự động</p><div className="case-facts"><h3>THÔNG TIN HỒ SƠ</h3><p><span>Tác giả</span><b>{file.author}</b></p><p><span>Phiên bản</span><b>{file.version}</b></p><p><span>Bối cảnh</span><b>{file.theme}</b></p><p><span>Kết thúc</span><b>{file.endings.length} khả năng</b></p></div></motion.aside></div></motion.section>;
}

function GameContent({ tab, file, found, visible, onFind, onEvidence, accused, onAccuse, onSubmit }: { tab:Tab; file:CaseFile; found:string[]; visible:Evidence[]; onFind:(id:string)=>void; onEvidence:(e:Evidence)=>void; accused:string|null; onAccuse:(id:string)=>void; onSubmit:()=>void }) {
  if (tab === "scene") return <div className="content-wrap"><SectionTitle kicker="ĐỊA ĐIỂM 01" title={file.locations[0].name} desc={file.locations[0].description} /><div className="scene-board"><div className="scene-visual"><div className="scene-window" /><div className="scene-clock">00:07</div><div className="scene-desk" /><div className="scene-lamp" /><EvidenceHotspot className="h1" id="ev-04" label="Kiểm tra đồng hồ" found={found} onFind={onFind} /><EvidenceHotspot className="h2" id="ev-05" label="Kiểm tra bàn" found={found} onFind={onFind} /><EvidenceHotspot className="h3" id="ev-06" label="Kiểm tra cửa sổ" found={found} onFind={onFind} /></div><aside className="location-notes"><h3>GHI CHÚ HIỆN TRƯỜNG</h3><p>Chạm vào các điểm đánh dấu để khám nghiệm. Một số dấu vết chỉ xuất hiện sau khi điều kiện được mở.</p><div><span className="pulse" /> {Math.max(0, 6-found.length)} điểm chưa kiểm tra</div><h3>ĐỊA ĐIỂM KẾT NỐI</h3>{file.locations.slice(1).map((l,i)=><button key={l.name} className={i>0?"locked":""}><MapPin />{l.name}{i>0&&<LockKeyhole />}</button>)}</aside></div></div>;
  if (tab === "evidence") return <div className="content-wrap"><SectionTitle kicker="KHO VẬT CHỨNG" title="Chứng cứ đã thu thập" desc="Kiểm tra từng vật chứng. Những chi tiết quan trọng có thể mở khóa câu hỏi mới." /><motion.div className="evidence-grid" initial="hidden" animate="show" variants={{hidden:{opacity:0},show:{opacity:1,transition:{staggerChildren:.055}}}}>{visible.map((e,i)=><motion.button variants={{hidden:{opacity:0,y:16,rotate:-.6},show:{opacity:1,y:0,rotate:0}}} transition={{duration:.28}} className="evidence-card" key={e.id} onClick={()=>onEvidence(e)}><span className="evidence-no">#{String(i+1).padStart(2,"0")}</span><div className="evidence-icon"><Fingerprint /></div><small>{e.type} · {e.location}</small><h3>{e.title}</h3><p>{e.description}</p><footer><span className={`importance ${e.importance}`}>{e.importance}</span><span className="open-file">MỞ HỒ SƠ <ChevronRight /></span></footer></motion.button>)}{Array.from({length:Math.max(0,file.evidence.length-visible.length)}).slice(0,3).map((_,i)=><div className="evidence-card locked-card" key={i}><LockKeyhole/><span>CHƯA PHÁT HIỆN</span></div>)}</motion.div></div>;
  if (tab === "people") return <div className="content-wrap"><SectionTitle kicker="HỒ SƠ NHÂN SỰ" title="Nhân vật liên quan" desc="Mỗi người đều có một phần sự thật. Không phải ai cũng sẵn sàng nói ra." /><div className="people-grid">{file.characters.map((p,i)=><article className="person-card" key={p.id}><div className={`portrait portrait-${i}`}><UserRound /></div><div><small>{p.occupation} · {p.age} TUỔI</small><h3>{p.name}</h3><p>{p.relationship}</p><button>THẨM VẤN <ChevronRight /></button></div></article>)}</div></div>;
  if (tab === "timeline") return <div className="content-wrap"><SectionTitle kicker="TÁI DỰNG DIỄN BIẾN" title="Timeline vụ án" desc="So sánh lời khai với sự kiện đã xác minh để tìm ra khoảng trống." /><div className="timeline">{file.timeline.map((t,i)=><article key={t.time}><time>{t.time}</time><i /><div><small>{t.location}</small><h3>{t.actor}</h3><p>{t.action}</p>{i===2&&<span className="conflict">MÂU THUẪN LỜI KHAI</span>}</div></article>)}</div></div>;
  return <div className="content-wrap deduction"><SectionTitle kicker="BẢNG SUY LUẬN" title="Đưa ra kết luận" desc="Chọn nghi phạm bạn tin là hung thủ. Hãy chắc rằng chuỗi chứng cứ đã đủ thuyết phục." /><div className="deduction-grid"><section className="suspect-list"><h3>01 — CHỌN NGHI PHẠM</h3>{file.characters.map((p,i)=><button key={p.id} className={accused===p.id?"selected":""} onClick={()=>onAccuse(p.id)}><span className={`avatar avatar-${i}`}><UserRound/></span><div><b>{p.name}</b><small>{p.occupation}</small></div>{accused===p.id&&<Check/>}</button>)}</section><section className="theory"><h3>02 — LẬP LUẬN</h3><div className="theory-card"><span>ĐỘNG CƠ</span><p>{accused ? "Che giấu bí mật có thể phá hủy danh tiếng và sự nghiệp." : "Chọn nghi phạm để bắt đầu xây dựng giả thuyết."}</p></div><div className="theory-card"><span>CHỨNG CỨ CHÍNH</span><div className="evidence-chips">{visible.slice(0,3).map(e=><i key={e.id}>{e.title}</i>)}</div></div><button className="primary wide" disabled={!accused} onClick={onSubmit}>NIÊM PHONG KẾT LUẬN <Target /></button><small className="warning">Kết luận không thể thay đổi sau khi gửi.</small></section></div></div>;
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
