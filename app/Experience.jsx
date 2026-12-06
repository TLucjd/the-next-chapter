'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { countdownParts, defaultEvent } from '../lib/event';

const categoryCopy = {
  friend: 'Mình rất mong bạn có thể đến chung vui và cùng lưu lại một kỷ niệm đẹp trong ngày tốt nghiệp.',
  close_friend: 'Cảm ơn vì đã ở bên mình qua những ngày đáng nhớ. Ngày đặc biệt này sẽ trọn vẹn hơn nếu có bạn.',
  family: 'Con luôn biết ơn tình yêu và sự đồng hành của gia đình. Con mong được chia sẻ khoảnh khắc này cùng cả nhà.',
  teacher: 'Em biết ơn những lời chỉ dẫn và sự động viên của thầy cô. Em rất mong được đón thầy cô trong ngày tốt nghiệp.',
  colleague: 'Cảm ơn anh chị và các bạn đã đồng hành cùng mình. Mình rất mong được gặp mọi người trong ngày đặc biệt này.',
};
const statusLabels = { yes: 'Sẽ tham dự', maybe: 'Chưa chắc chắn', no: 'Không thể tham dự' };

function useReveal(active) {
  useEffect(() => {
    if (!active || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [active]);
}

function Countdown({ event }) {
  const [state, setState] = useState(null);
  useEffect(() => { const tick = () => { const date = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(part => [part.type, part.value])); const today = `${date.year}-${date.month}-${date.day}`; setState({ parts: countdownParts(event), phase: today === event.date ? 'today' : today > event.date ? 'past' : 'before' }); }; tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer); }, [event]);
  return <div className="countdown countdown-poster" aria-label={state?.phase === 'before' ? 'Đếm ngược đến ngày lễ' : 'Trạng thái ngày lễ'}>
    <div className="countdown-poster-head"><span>THE MOMENT IS NEAR <b>✦</b></span><span>ĐẾM NGƯỢC ĐẾN NGÀY TỐT NGHIỆP</span></div>
    {state && state.phase !== 'before' ? <p className="countdown-message">{state.phase === 'today' ? 'Hôm nay là một chương mới.' : 'Một chương mới đã bắt đầu.'}</p> : (state?.parts || [0, 0, 0, 0]).map((value, index) => <div className={`count-unit count-unit-${index}`} key={index}><span className="count-number" key={value}>{String(value).padStart(2, '0')}</span><small>{['NGÀY', 'GIỜ', 'PHÚT', 'GIÂY'][index]}</small><span className="count-ticks" aria-hidden="true" /></div>)}
  </div>;
}

function GuestPass({ guest, event, onClose }) {
  const canvas = useRef(null);
  function save() {
    const c = canvas.current, ctx = c.getContext('2d'); c.width = 1200; c.height = 675;
    ctx.fillStyle = '#171614'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#c8a47e'; ctx.lineWidth = 3; ctx.strokeRect(38, 38, 1124, 599);
    ctx.fillStyle = '#c8a47e'; ctx.font = '25px Arial'; ctx.fillText('FPT UNIVERSITY  /  CLASS OF 2026', 90, 115);
    ctx.fillStyle = '#f5efe5'; ctx.font = '86px Georgia'; ctx.fillText('The Next Chapter.', 90, 240);
    ctx.font = '38px Georgia'; ctx.fillText(guest, 90, 350);
    ctx.font = '26px Arial'; ctx.fillText(`${event.date.split('-').reverse().join('.')}  /  HUỲNH TẤN LỰC`, 90, 450);
    ctx.font = '20px Arial'; ctx.fillText('Thiệp lưu niệm · Không phải vé vào cửa chính thức', 90, 565);
    const link = document.createElement('a'); link.download = 'the-next-chapter-guest-pass.png'; link.href = c.toDataURL('image/png'); link.click();
  }
  return <div className="guest-pass"><div className="pass-head"><span>DIGITAL KEEPSAKE / 2026</span><button type="button" onClick={onClose} aria-label="Đóng thẻ lưu niệm">×</button></div><p>THE NEXT CHAPTER</p><h3>{guest}</h3><span>{event.date.split('-').reverse().join('.')} · FPT UNIVERSITY</span><small>Thiệp lưu niệm · Không phải vé vào cửa chính thức</small><button type="button" className="text-button" onClick={save}>Lưu thành ảnh ↗</button><canvas ref={canvas} hidden /></div>;
}

function useAmbientMusic(url) {
  const audio = useRef(null);
  const fade = useRef(null);
  const synth = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const pause = () => {
      if (document.hidden) {
        audio.current?.pause();
        synth.current?.stop();
      } else if (on) {
        if (url && audio.current) audio.current.play().catch(() => setOn(false));
        else synth.current?.start();
      }
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, [on, url]);

  useEffect(() => () => {
    clearInterval(fade.current);
    synth.current?.destroy();
  }, []);

  function fadeTo(target, done) {
    clearInterval(fade.current);
    fade.current = setInterval(() => {
      if (!audio.current) { clearInterval(fade.current); return; }
      const next = Math.max(0, Math.min(1, audio.current.volume + (target ? .08 : -.08)));
      audio.current.volume = next;
      if (next === target) { clearInterval(fade.current); done?.(); }
    }, 60);
  }

  function ensureSynth() {
    if (synth.current) return synth.current;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1450;
    master.connect(filter);
    filter.connect(ctx.destination);

    // Gentle warm graduation arpeggio (Fmaj9 - Dm9 - Bbmaj7 - C6)
    const chords = [
      [349.23, 440.0, 523.25, 659.25, 783.99],
      [293.66, 349.23, 440.0, 523.25, 659.25],
      [233.08, 293.66, 349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0, 440.0, 523.25],
    ];
    let step = 0;
    let timer = null;
    let playing = false;

    const playNote = (freq, time, dur = 2.6) => {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      harm.frequency.setValueAtTime(freq * 2, time);
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.18;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.18, time + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      harm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(master);
      osc.start(time);
      harm.start(time);
      osc.stop(time + dur + 0.05);
      harm.stop(time + dur + 0.05);
    };

    const tick = () => {
      if (!playing) return;
      const chord = chords[Math.floor(step / 5) % chords.length];
      const freq = chord[step % chord.length];
      playNote(freq, ctx.currentTime, 2.5);
      if (step % 5 === 0) playNote(chord[0] / 2, ctx.currentTime, 3.6);
      step++;
    };

    synth.current = {
      async start() {
        if (playing) return;
        if (ctx.state === 'suspended') await ctx.resume();
        playing = true;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.95, ctx.currentTime, 0.25);
        tick();
        timer = setInterval(tick, 720);
      },
      stop() {
        playing = false;
        clearInterval(timer);
        timer = null;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      },
      destroy() {
        playing = false;
        clearInterval(timer);
        ctx.close().catch(() => {});
      },
    };
    return synth.current;
  }

  async function start() {
    if (localStorage.getItem('chapter-sound') === 'off') return;
    try {
      if (url && audio.current) {
        audio.current.volume = 0;
        await audio.current.play();
        fadeTo(1);
      } else {
        await ensureSynth()?.start();
      }
      setOn(true);
    } catch {
      setOn(false);
    }
  }

  async function toggle() {
    if (!url) return;
    if (on) {
      if (url && audio.current) fadeTo(0, () => audio.current?.pause());
      else synth.current?.stop();
      setOn(false);
      localStorage.setItem('chapter-sound', 'off');
    } else {
      localStorage.setItem('chapter-sound', 'on');
      try {
        if (url && audio.current) {
          audio.current.volume = 0;
          await audio.current.play();
          fadeTo(1);
        } else {
          await ensureSynth()?.start();
        }
        setOn(true);
      } catch {
        setOn(false);
      }
    }
  }

  return { audio, on, start, toggle };
}

export default function Experience({
  invitationToken = '',
  initialEvent = null,
  initialGuest = null,
  initialError = '',
  campusImage = '',
}) {
  const introKey = invitationToken ? `chapter-intro-seen:${invitationToken}` : 'chapter-intro-seen';
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [justOpened, setJustOpened] = useState(false);
  const [guest, setGuest] = useState(initialGuest?.name || 'Bạn');
  const [category, setCategory] = useState(initialGuest?.category || 'friend');
  const [salutation, setSalutation] = useState(initialGuest?.salutation || '');
  const [message, setMessage] = useState(initialGuest?.message || '');
  const [status, setStatus] = useState(initialGuest?.status || 'yes');
  const [wish, setWish] = useState(initialGuest?.wish || '');
  const [event, setEvent] = useState(initialEvent || defaultEvent);
  const [loadError, setLoadError] = useState(initialError || '');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(Boolean(initialGuest?.status));
  const [pass, setPass] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const coverRef = useRef(null);
  const journeyRef = useRef(null);
  const timerRef = useRef(null);
  const music = useAmbientMusic(event.audioUrl);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!invitationToken) {
      setGuest((params.get('guest') || 'Bạn').slice(0, 100));
      try { const saved = JSON.parse(localStorage.getItem('graduation-demo') || 'null'); if (saved) { setStatus(saved.status || 'yes'); setWish(saved.wish || ''); setSubmitted(true); } } catch {}
    }
    if (sessionStorage.getItem(introKey)) setOpened(true);
    if (!initialEvent) fetch('/api/event').then(r => r.json()).then(setEvent).catch(() => {});
    if (invitationToken && !initialGuest && !initialError) {
      fetch(`/api/invite?token=${encodeURIComponent(invitationToken)}`).then(async r => { const data = await r.json(); if (!r.ok) throw Error(data.error || 'Không thể tải thiệp mời'); return data; }).then(data => { setGuest(data.name); setCategory(data.category || 'friend'); setSalutation(data.salutation || ''); setMessage(data.message || ''); setStatus(data.status || 'yes'); setWish(data.wish || ''); setSubmitted(Boolean(data.status)); }).catch(error => setLoadError(error.message));
    }
    return () => clearTimeout(timerRef.current);
  }, [invitationToken, introKey, initialEvent, initialGuest, initialError]);
  useReveal(opened);
  useEffect(() => {
    if (!opened || !journeyRef.current) return;
    const section = journeyRef.current;
    const chapters = [...section.querySelectorAll('.journey-chapter')];
    const campus = section.querySelector('.journey-campus');
    const track = section.querySelector('.journey-track');
    const path = section.querySelector('.journey-path-draw');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function update() {
      frame = 0;
      if (reduceMotion.matches) {
        section.style.setProperty('--journey-progress', '1');
        section.style.setProperty('--campus-reveal', '1');
        section.style.setProperty('--track-progress', '1');
        if (path) path.style.strokeDashoffset = '0';
        campus?.classList.add('is-reached');
        chapters.forEach(chapter => chapter.classList.add('is-reached'));
        return;
      }
      const rect = section.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (innerHeight * .8 - rect.top) / (rect.height + innerHeight * .35)));
      section.style.setProperty('--journey-progress', progress.toFixed(3));
      if (campus) {
        const campusRect = campus.getBoundingClientRect();
        const reveal = Math.max(0, Math.min(1, (innerHeight * .82 - campusRect.top) / (innerHeight * .45 + campusRect.height * .55)));
        section.style.setProperty('--campus-reveal', reveal.toFixed(3));
        campus.classList.toggle('is-reached', reveal > .54);
      }
      if (path && track) {
        const trackRect = track.getBoundingClientRect();
        const pathProgress = Math.max(0, Math.min(1, (innerHeight * .8 - trackRect.top) / (trackRect.height + innerHeight * .2)));
        section.style.setProperty('--track-progress', pathProgress.toFixed(3));
        path.style.strokeDashoffset = String(1 - pathProgress);
      }
      chapters.forEach(chapter => chapter.classList.toggle('is-reached', chapter.getBoundingClientRect().top < innerHeight * .82));
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduceMotion.addEventListener('change', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduceMotion.removeEventListener('change', schedule);
      cancelAnimationFrame(frame);
    };
  }, [opened]);

  function finishOpen(animated = false) {
    sessionStorage.setItem(introKey, '1'); setJustOpened(animated); setOpened(true); setOpening(false);
    if (invitationToken && !loadError) fetch('/api/invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: invitationToken, action: 'open' }) }).catch(() => {});
    requestAnimationFrame(() => coverRef.current?.focus());
  }
  function open(skip = false) {
    if (opening && !skip) return;
    clearTimeout(timerRef.current);
    if (skip || matchMedia('(prefers-reduced-motion: reduce)').matches) { finishOpen(false); return; }
    setOpening(true);
    timerRef.current = setTimeout(() => finishOpen(true), 2550);
  }
  async function submit(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setNotice('');
    try {
      if (invitationToken) {
        const response = await fetch('/api/invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: invitationToken, action: 'rsvp', status, wish }) });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw Error(data.error || 'Không thể gửi phản hồi');
        if (typeof data.wish === 'string') setWish(data.wish);
        setNotice('Cảm ơn bạn! Phản hồi đã được lưu.');
      } else { localStorage.setItem('graduation-demo', JSON.stringify({ guest, status, wish })); setNotice('Đã lưu bản demo trên thiết bị này. Cần link mời riêng để gửi phản hồi cho chủ tiệc.'); }
      setSubmitted(true);
      if (status === 'yes' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { setConfetti(true); setTimeout(() => setConfetti(false), 2400); }
    } catch (error) { setNotice(error.message || 'Chưa gửi được. Vui lòng thử lại.'); }
    finally { setBusy(false); }
  }
  function calendar() {
    if (!event.time || !event.venue) return;
    const stamp = `${event.date.replaceAll('-', '')}T${event.time.replace(':', '')}00`;
    const text = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nDTSTART;TZID=Asia/Ho_Chi_Minh:${stamp}\r\nSUMMARY:Graduation - Huỳnh Tấn Lực\r\nLOCATION:${(event.address || event.venue).replaceAll(',', '\\,')}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); link.download = 'the-next-chapter.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const directionsUrl = event.mapUrl || ((event.address || event.venue)
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(event.address || event.venue)}`
    : '');

  const audioEl = event.audioUrl ? <audio ref={music.audio} src={event.audioUrl} loop preload="none" /> : null;

  if (!opened) return <>{audioEl}<main className={`intro intro-v4 ${opening ? 'opening' : ''}`}>
    <div className="grain" aria-hidden="true" />
    <div className="intro-top"><span>FPT UNIVERSITY</span><span>CLASS OF 2026</span></div>
    <div className="intro-v4-body">
      <div className="intro-v4-copy">
        <p className="eyebrow">01 / THE SECRET INVITATION</p>
        <h1><span>A letter</span><em>for you.</em></h1>
        <p className="intro-sub">Một lời mời đặc biệt dành riêng cho {guest}.</p>
        <div className="intro-v4-actions"><button type="button" className="intro-cta" onClick={() => open()}>CHẠM ĐỂ MỞ THƯ <span>↗</span></button><button type="button" className="skip" onClick={() => open(true)}>{opening ? 'Bỏ qua hiệu ứng →' : 'Vào thiệp ngay →'}</button></div>
      </div>
      <div className="intro-v4-object">
        <span className="intro-v4-number" aria-hidden="true">01</span>
        <span className="intro-v4-object-label">A PERSONAL INVITATION <span>✦</span> 2026</span>
        <button type="button" className="envelope" onClick={() => open()} aria-label="Mở phong thư">
          <span className="env-back" />
          <span className="env-letter"><small>FPT UNIVERSITY / CLASS OF 2026</small><strong>DÀNH RIÊNG<br/>CHO {guest}</strong><small>20 DECEMBER 2026</small></span>
          <span className="env-flap" /><span className="env-front" /><span className="env-seal">L</span>
        </button>
        <span className="intro-v4-object-foot">SEALED FOR {guest.toLocaleUpperCase('vi-VN')}</span>
      </div>
    </div>
    <p className="intro-foot">AN INVITATION TO REMEMBER <span>✦</span> 20 DECEMBER 2026</p>
    <div className="intro-veil" aria-hidden="true" />
  </main></>;

  return <>{audioEl}<main className={`experience ${justOpened ? 'experience-enter' : ''}`}><nav className="site-nav"><a href="#cover" className="brand">THE NEXT CHAPTER<span>.</span></a><div><a href="#day">Thông tin buổi lễ</a><a href="#rsvp">RSVP ↗</a></div></nav>{event.audioUrl && <button className="sound-toggle" type="button" onClick={music.toggle} aria-label={music.on ? 'Tắt âm thanh' : 'Bật âm thanh'} aria-pressed={music.on}><span aria-hidden="true">♪</span><span className="sound-toggle-label">{music.on ? 'Sound on' : 'Sound off'}</span></button>}
    {loadError && <div className="invite-error" role="alert">{loadError}. Bạn vẫn có thể xem thiệp chung, nhưng không thể gửi phản hồi.</div>}
    <section id="cover" className="cover cover-v3" tabIndex={-1} ref={coverRef} aria-label="Bìa tạp chí tốt nghiệp">
      <div className="cover-v3-surface" aria-hidden="true" />
      <div className="cover-v3-edition">FPT UNIVERSITY <span> / </span> GRADUATION SPECIAL EDITION</div>
      <h1 className="cover-v3-back" aria-label="The Next Chapter"><span>THE</span><span>NEXT</span></h1>
      <div className="cover-v3-year" aria-hidden="true">2026</div>
      <div className="cover-v3-person"><Image src="/portrait-cutout-v2.webp" alt="Huỳnh Tấn Lực trong áo tốt nghiệp, cầm chứng nhận" fill priority unoptimized sizes="(max-width: 760px) 100vw, 58vw" /></div>
      <div className="cover-v3-front" aria-hidden="true">CHAPTER<span>.</span></div>
      <div className="cover-v3-footer"><p>HUỲNH TẤN LỰC <span>·</span> SOFTWARE ENGINEERING</p><strong><span>20</span> DECEMBER 2026</strong><a href="#letter">MỞ LỜI MỜI <span>↗</span></a></div>
    </section>
    <section id="letter" className="letter scene reveal"><div className="section-index">03 <span>—</span> A PERSONAL LETTER</div><div className="letter-inner"><p className="letter-kicker">DEAR {guest.toLocaleUpperCase('vi-VN')},</p><h2>Gửi <em>{salutation || guest},</em></h2><div className="letter-copy"><p>Tháng Mười Hai này, mình sẽ khép lại quãng thời gian học tập tại FPT University. Mình muốn chia sẻ khoảnh khắc ấy với những người đã góp mặt trong hành trình của mình.</p><p>{message || categoryCopy[category]}</p><p>Hẹn gặp bạn!</p></div><div className="signature-wrap"><span>WITH GRATITUDE,</span><strong>Tấn Lực</strong></div></div><div className="letter-margin">THE END OF A CHAPTER<br/>THE BEGINNING OF A NEW JOURNEY</div></section>
    <section id="journey" className="journey journey-motion scene reveal" ref={journeyRef} aria-labelledby="journey-heading">
      <div className="journey-technical-grid" aria-hidden="true" />
      <div className="journey-meta"><div className="section-index">04 <span>—</span> THE JOURNEY IN MOTION</div><span>FPT UNIVERSITY / SOFTWARE ENGINEERING</span></div>
      <div className="journey-origin"><span className="journey-coordinate">01—04 / THE TRANSFORMATION</span><h2 id="journey-heading"><span className="journey-from">From</span><span className="journey-student">Student<span className="accent">.</span></span></h2><p>Những năm tháng học tập, rồi một ngày bước sang chương mới.</p></div>
      {campusImage && <figure className="journey-campus">
        <div className="journey-campus-frame"><Image src={campusImage} alt="Tòa nhà và bảng chữ FPT University tại cơ sở Quy Nhơn" fill sizes="(max-width: 900px) 100vw, 88vw" /></div>
        <strong className="journey-campus-title">Where it all<br/>began.</strong>
        <figcaption><span>01 / A PLACE TO BEGIN</span><span>FPT University Quy Nhơn — nơi hành trình bắt đầu</span></figcaption>
      </figure>}
      <div className="journey-track">
        <svg className="journey-path" viewBox="0 0 1000 670" preserveAspectRatio="none" aria-hidden="true"><path className="journey-path-base" d="M 70 60 C 70 250 470 260 630 200 S 600 325 270 355 S 390 510 610 520" pathLength="1"/><path className="journey-path-draw" d="M 70 60 C 70 250 470 260 630 200 S 600 325 270 355 S 390 510 610 520" pathLength="1"/></svg>
        <div className="journey-chapter journey-chapter-1"><span className="journey-node" aria-hidden="true"/><span className="journey-chapter-id">01 / LEARN</span><h3>Những ngày đầu</h3><p>Học tập tại FPT University, bắt đầu từ những câu hỏi đầu tiên.</p></div>
        <div className="journey-chapter journey-chapter-2"><span className="journey-node" aria-hidden="true"/><span className="journey-chapter-id">02 / BUILD</span><h3>Tư duy phần mềm</h3><p>Từ bài học đến cách nhìn một vấn đề qua lăng kính kỹ thuật.</p></div>
        <div className="journey-chapter journey-chapter-3"><span className="journey-node" aria-hidden="true"/><span className="journey-chapter-id">03 / ACHIEVE</span><h3>Ngày tốt nghiệp</h3><p>20.12.2026 — cột mốc được chia sẻ cùng những người thân mến.</p></div>
        <div className="journey-chapter journey-chapter-4"><span className="journey-node" aria-hidden="true"/><span className="journey-chapter-id">04 / GROW</span><h3>Chương tiếp theo</h3><p>Hành trình phía trước vẫn đang được viết tiếp.</p></div>
      </div>
      <div className="journey-destination"><span className="journey-coordinate">SOFTWARE ENGINEERING / NEXT CHAPTER ↗</span><h2><span className="journey-to">to</span><span className="journey-engineer">Engineer<span className="accent">.</span></span></h2><p>Và hành trình ấy tiếp tục vào ngày 20 tháng 12.</p></div>
    </section>
    <section id="day" className="day scene reveal">
      <div className="section-index">05 <span>—</span> THE BIG DAY</div>
      <div className="day-grid">
        <div>
          <p className="eyebrow">SAVE THE DATE</p>
          <h2>One day.<br/><em>Every memory.</em></h2>
          <div className="day-date">20<span>DECEMBER<br/>2026</span></div>
          <p className="day-weekday">CHỦ NHẬT · VIỆT NAM</p>
        </div>
        <div className="day-details">
          <div><small>THỜI GIAN</small><p>{event.time || 'Giờ sẽ được cập nhật'} {event.time && <span className="day-timezone">(giờ Việt Nam)</span>}</p></div>
          <div><small>ĐỊA ĐIỂM</small><p>{event.venue || 'Địa điểm sẽ được cập nhật'}</p>{event.address && <span>{event.address}</span>}</div>
          <div className="day-actions">
            {directionsUrl && event.venue && <a href={directionsUrl} target="_blank" rel="noopener noreferrer">Chỉ đường ↗</a>}
            <button type="button" onClick={calendar} disabled={!event.time || !event.venue}>Thêm vào lịch ↗</button>
          </div>
        </div>
      </div>
      {event.venue && <div className="venue-map">
        <div className="venue-map-copy">
          <span>FIND YOUR WAY / 01</span>
          <h3>Hẹn gặp bạn<br/><em>tại đây.</em></h3>
          <p>{event.venue}<br/>{event.address}</p>
          {directionsUrl && <a href={directionsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Mở Google Maps chỉ đường đến ${event.venue}`}>MỞ GOOGLE MAPS <span>↗</span></a>}
        </div>
        <div className={`venue-map-frame ${event.address === defaultEvent.address && event.venue === defaultEvent.venue ? '' : 'venue-map-frame-custom'}`}>
          {(event.address !== defaultEvent.address || event.venue !== defaultEvent.venue) && <strong>{event.venue}<small>{event.address}</small></strong>}
          <span>SƠ ĐỒ MINH HỌA · XEM LỘ TRÌNH TRÊN GOOGLE MAPS</span>
        </div>
      </div>}
      <Countdown event={event}/>
      <p className="count-note">{event.time ? 'Đếm ngược đến buổi lễ · Asia/Ho_Chi_Minh' : 'Đếm ngược theo ngày · Giờ cụ thể sẽ được cập nhật'}</p>
    </section>
    <section id="rsvp" className="rsvp scene reveal"><div className="section-index">06 <span>—</span> BE MY GUEST</div><div className="rsvp-grid"><div className="rsvp-editorial"><p className="eyebrow">A PERSONAL INVITATION</p><h2>See you<br/><em>there?</em></h2><p>Một lời hồi âm, một lời chúc, hay chỉ một câu chuyện nhỏ — mình rất mong được nghe từ bạn.</p><div className="rsvp-editorial-stamp">FPT UNIVERSITY <span>✦</span> 20.12.2026</div></div><form onSubmit={submit}><div className="ticket-top"><span>THE NEXT CHAPTER / GUEST TICKET</span><span>06 — 26</span></div><div className="rsvp-personal"><span>THIỆP MỜI DÀNH RIÊNG CHO</span><strong>{guest}</strong><small>20 DECEMBER 2026 · 08:00 · GIA LAI</small></div><div className="ticket-fields"><label htmlFor="guest-name">TÊN KHÁCH MỜI</label><input id="guest-name" value={guest} readOnly={Boolean(invitationToken)} onChange={e => setGuest(e.target.value)} required maxLength={100} /><fieldset><legend>BẠN CÓ THỂ THAM DỰ?</legend><div className="choices">{Object.entries(statusLabels).map(([value, label]) => <button type="button" key={value} aria-pressed={status === value} className={status === value ? 'selected' : ''} onClick={() => setStatus(value)}>{label}</button>)}</div></fieldset><label htmlFor="wish">LỜI NHẮN / LỜI CHÚC</label><textarea id="wish" value={wish} onChange={e => setWish(e.target.value)} maxLength={1000} placeholder="Viết vài dòng gửi đến Tấn Lực..."/><span className="char-count">{wish.length} / 1000</span><button className="submit" disabled={busy || Boolean(loadError)}>{busy ? 'Đang gửi…' : submitted ? 'Cập nhật phản hồi ↗' : 'Gửi phản hồi ↗'}</button><p className="form-note" role="status" aria-live="polite">{notice || (submitted ? `Phản hồi hiện tại: ${statusLabels[status]}` : (!invitationToken ? 'Chế độ demo: phản hồi chỉ lưu trên thiết bị này.' : 'Lời nhắn của bạn chỉ hiển thị với chủ tiệc.'))}</p>{submitted && <div className={`rsvp-response rsvp-response-${status}`}><span>PHẢN HỒI ĐÃ ĐƯỢC GHI NHẬN</span><strong>{status === 'yes' ? 'Hẹn gặp bạn tại buổi lễ.' : status === 'maybe' ? 'Mình sẽ đợi tin từ bạn.' : 'Cảm ơn lời hồi âm của bạn.'}</strong>{status === 'yes' && <button type="button" className="pass-button" onClick={() => setPass(true)}>Xem thẻ lưu niệm ↗</button>}</div>}{pass && <GuestPass guest={guest} event={event} onClose={() => setPass(false)}/>}</div><div className="ticket-bottom"><span>ADMIT ONE / KEEPSAKE EDITION</span><span>✦ THE NEXT CHAPTER</span></div></form></div></section>
    <section id="final" className="final scene reveal final-v3">
      <div className="final-v3-stage">
        <div className="final-v3-light" aria-hidden="true" />
        <p className="final-v3-stage-label">FPT UNIVERSITY <span> / </span> CLASS OF 2026</p>
        <div className="final-v3-outline" aria-hidden="true">2026</div>
        <div className="final-v3-person"><Image src="/curtain.webp" alt="Huỳnh Tấn Lực trong áo tốt nghiệp, cầm chứng nhận trước phông rèm cam" fill loading="eager" sizes="100vw" /></div>
        <div className="final-v3-drape final-v3-drape-left" aria-hidden="true" />
        <div className="final-v3-drape final-v3-drape-right" aria-hidden="true" />
        <div className="final-v3-stage-bottom" aria-hidden="true">THE NEXT CHAPTER <span>✦</span> 20.12.2026</div>
        <div className="final-copy"><div className="section-index">07 <span>—</span> THE FINAL CURTAIN</div><p className="eyebrow">THIS IS NOT THE END</p><h2>To be<br/><em>continued.</em></h2><p>Cảm ơn vì đã là một phần trong hành trình của mình.</p><span>SEE YOU THERE · 20.12.2026</span></div>
      </div>
    </section>
    <footer className="site-footer"><span>THE NEXT CHAPTER © 2026</span><button type="button" onClick={() => { sessionStorage.removeItem(introKey); setOpened(false); window.scrollTo(0, 0); }}>↻ Xem lại từ đầu</button><a href="#cover">VỀ ĐẦU TRANG ↑</a></footer>
    {confetti && <div className="confetti" aria-hidden="true">{Array.from({ length: 35 }, (_, i) => <i key={i} style={{ left: `${i * 37 % 100}%`, background: ['#c8a47e', '#962d32', '#c17b36'][i % 3], animationDelay: `${i % 7 * .06}s` }} />)}</div>}
  </main></>;
}
