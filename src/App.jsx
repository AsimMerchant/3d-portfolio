import { lazy, Suspense, useEffect, useState } from 'react'

const SignalScene = lazy(() => import('./components/SignalScene.jsx'))

const heroStages = [
  {
    number: '01',
    label: 'Reference',
    title: 'Everything starts from a stable reference.',
    text: 'A crystal, an RTC, a clock that drifts with temperature. Before any system can be trusted, something in it has to keep honest time.',
  },
  {
    number: '02',
    label: 'Hardware',
    title: 'First the constraints are physical.',
    text: 'Boot flows, peripherals, power budgets, bare metal and FreeRTOS. The machine does not care what you intended — only what you wrote.',
  },
  {
    number: '03',
    label: 'Coordination',
    title: 'Then separate parts have to agree.',
    text: 'Wi-SUN MAC timing across a radio mesh, and railway interlocking where two nodes disagreeing about state is not a bug report — it is a train.',
  },
  {
    number: '04',
    label: 'Services',
    title: 'The same constraints move up into software.',
    text: 'Java and React talking to corrugated-box manufacturing machinery. The deadlines are softer; the reasoning is identical.',
  },
  {
    number: '05',
    label: 'Field',
    title: 'And then it crosses back into hardware.',
    text: 'MRP-ANDROID: one phone, one Bluetooth thermal printer, no internet. Software that has to survive a warehouse rather than a staging server.',
  },
  {
    number: '06',
    label: 'Review',
    title: 'AI opens the loop. Judgment closes it.',
    text: 'I plan and implement faster with AI in the workflow. What has not changed is that something still has to be responsible for whether it is correct.',
  },
]

const evolution = [
  {
    index: '01',
    period: '2018 — 2021',
    role: 'Embedded foundations',
    company: 'Collabera · client: Xilinx',
    text: 'Training labs and automation across ARM SoCs, Linux, bare metal, FreeRTOS, device peripherals, boot flows, and platform-management firmware.',
    signal: 'PHYSICAL I/O',
  },
  {
    index: '02',
    period: '2021 — 2022',
    role: 'Safe state transitions',
    company: 'Siemens',
    text: 'Railway interlocking software—and a Python tool that checked ST-IEC 61131, translated it module by module to C++, then compiled and ran it for the target platform.',
    signal: 'STATE / SAFETY',
  },
  {
    index: '03',
    period: '2022 — 2024',
    role: 'Network time',
    company: 'Landis+Gyr',
    text: 'Wi-SUN MAC timing, RTC and crystal behavior, temperature-drift compensation, and endpoint power analysis. One optimization extended the calculated battery life from 11 to 20 years.',
    signal: 'CLOCK / RADIO',
  },
  {
    index: '04',
    period: '2024 — NOW',
    role: 'Software at system scale',
    company: 'Altimetrik → Bounteous x Accolite',
    text: 'From C, C++ and FreeRTOS assignments to Java and React software that communicates with corrugated-box manufacturing machinery and supports production visibility.',
    signal: 'MACHINE / APP',
  },
]

const mrpSteps = [
  {
    id: 'create',
    number: '01',
    label: 'Create',
    title: 'A receipt begins offline.',
    text: 'The Kotlin and Jetpack Compose app stores receipt and collection state locally in Room, so the field workflow does not depend on internet access.',
    meta: 'KOTLIN · COMPOSE · ROOM',
  },
  {
    id: 'identify',
    number: '02',
    label: 'Identify',
    title: 'The paper carries system identity.',
    text: 'Each receipt gets a global UUID and device attribution. Its QR payload carries that identity with a short SHA-256-derived marker.',
    meta: 'UUID · QR · SHA-256',
  },
  {
    id: 'print',
    number: '03',
    label: 'Print',
    title: 'Software crosses into hardware.',
    text: 'Native ESC/POS commands generate the QR on a Bluetooth thermal printer. Connection and print work run away from the UI thread.',
    meta: 'BLUETOOTH · ESC/POS · COROUTINES',
  },
  {
    id: 'collect',
    number: '04',
    label: 'Collect',
    title: 'A scan becomes an audited event.',
    text: 'An in-app camera flow detects the QR, validates the receipt against local data, and guards against duplicate collection.',
    meta: 'CAMERAX · ML KIT · VALIDATION',
  },
  {
    id: 'discover',
    number: '05',
    label: 'Discover',
    title: 'Nearby devices find one another.',
    text: 'Android NSD advertises and discovers peers over the local network. Devices exchange receipt and collection data through a small JSON protocol.',
    meta: 'mDNS / NSD · TCP · JSON',
  },
  {
    id: 'reconcile',
    number: '06',
    label: 'Reconcile',
    title: 'Distributed state becomes one record.',
    text: 'Incoming records are reconciled with UUIDs, versions, and modification timestamps before reports show collected and outstanding receipts.',
    meta: 'VERSIONING · CONFLICTS · AUDIT',
  },
]

function Mark() {
  return (
    <a className="mark" href="#top" aria-label="Asim Merchant, back to top">
      <span className="mark-name">Asim Merchant</span>
      <span className="mark-signal" aria-hidden="true"><i /></span>
    </a>
  )
}

function Header() {
  return (
    <header className="site-header">
      <Mark />
      <nav aria-label="Primary navigation">
        <a href="#evolution">Evolution</a>
        <a href="#mrp">MRP-ANDROID</a>
        <a href="#method">Method</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  )
}

function Hero() {
  const [sceneReady, setSceneReady] = useState(false)
  const [stageIndex, setStageIndex] = useState(0)

  useEffect(() => {
    const load = () => setSceneReady(true)
    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(load, { timeout: 1400 })
      return () => window.cancelIdleCallback(idleId)
    }
    const timeoutId = window.setTimeout(load, 500)
    return () => window.clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    const updateStage = () => {
      const chapter = document.getElementById('top')
      if (!chapter) return
      const distance = Math.max(1, chapter.offsetHeight - window.innerHeight)
      const progress = Math.min(1, Math.max(0, -chapter.getBoundingClientRect().top / distance))
      // Each chapter holds for a full band of scroll rather than a single wheel notch.
      setStageIndex(Math.min(heroStages.length - 1, Math.floor(progress * heroStages.length)))
    }
    updateStage()
    window.addEventListener('scroll', updateStage, { passive: true })
    window.addEventListener('resize', updateStage)
    return () => {
      window.removeEventListener('scroll', updateStage)
      window.removeEventListener('resize', updateStage)
    }
  }, [])

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-sticky">
        <div className="hero-copy page-grid">
          <div className="hero-text" data-dimmed={stageIndex > 0 ? 'true' : 'false'}>
            <p className="eyebrow">Senior engineer · embedded to AI-assisted software</p>
            <h1 id="hero-title">I build systems<br />that stay <em>in sync.</em></h1>
            <p className="hero-intro">
              From clocks and radios to manufacturing software and offline field tools,
              I work where physical constraints meet reliable software.
            </p>
            <div className="hero-actions">
              <a className="button button-dark" href="#mrp">Follow the signal</a>
              <a className="text-link" href="/Asim-Merchant-Resume.pdf" target="_blank">Read résumé <span aria-hidden="true">↗</span></a>
            </div>
            <div className="hero-readout" aria-label="Portfolio themes">
              <span><b>INPUT</b> Physical systems</span>
              <span><b>PROCESS</b> Engineering judgment</span>
              <span><b>OUTPUT</b> Reliable software</span>
            </div>
          </div>
        </div>
        <div className="scene-wrap" aria-label="A field of independent timing elements coupling into phase lock">
          {sceneReady ? (
            <Suspense fallback={<div className="scene-loading" aria-label="Loading interactive system model"><span /></div>}>
              <SignalScene />
            </Suspense>
          ) : <div className="scene-loading" aria-label="Loading interactive system model"><span /></div>}
        </div>
        {/* All six chapters stay in the DOM for screen readers and indexing;
            scroll position decides which one is visible. */}
        <div className="hero-chapters page-grid" data-stage={stageIndex}>
          <ol className="hero-chapter-list">
            {heroStages.map((stage, index) => (
              <li key={stage.number} className="hero-chapter" data-active={index === stageIndex ? 'true' : 'false'}>
                <p className="hero-chapter-index"><span>{stage.number}</span> / 06 · {stage.label}</p>
                <h2>{stage.title}</h2>
                <p className="hero-chapter-text">{stage.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="hero-ticks" data-stage={stageIndex} aria-hidden="true">
          {heroStages.map((stage, index) => (
            <i key={stage.number} data-state={index === stageIndex ? 'on' : index < stageIndex ? 'past' : 'off'} />
          ))}
        </div>
        <div className="scroll-cue" data-dimmed={stageIndex > 0 ? 'true' : 'false'} aria-hidden="true"><span /> Scroll to bring the field into phase</div>
      </div>
    </section>
  )
}

function Evolution() {
  return (
    <section className="section evolution" id="evolution" aria-labelledby="evolution-title">
      <div className="section-heading page-grid">
        <p className="eyebrow">01 / Engineering evolution</p>
        <h2 id="evolution-title">Different layers.<br />The same discipline.</h2>
        <p>Timing, state, power, hardware, and people all impose constraints. My work has expanded; the way I reason about systems has stayed grounded.</p>
      </div>
      <ol className="timeline page-grid">
        {evolution.map((item) => (
          <li key={item.index}>
            <div className="timeline-index">{item.index}<span>{item.signal}</span></div>
            <div className="timeline-main">
              <p>{item.period}</p>
              <h3>{item.role}</h3>
              <span>{item.company}</span>
            </div>
            <p className="timeline-copy">{item.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ReceiptGraphic({ activeStep }) {
  const activeIndex = mrpSteps.findIndex((step) => step.id === activeStep)

  return (
    <div className={`receipt-machine state-${activeStep}`} aria-hidden="true">
      <div className="phone-device">
        <div className="phone-speaker" />
        <div className="phone-ui">
          <span className="ui-kicker">ACTIVE PROJECT</span>
          <strong>Field collection</strong>
          <div className="ui-rule" />
          <p>Receipt #0184</p>
          <p>₹ 2,500</p>
          <div className="ui-button">CREATE + PRINT</div>
        </div>
      </div>
      <div className="data-path">
        {mrpSteps.map((step, index) => <i key={step.id} className={index <= activeIndex ? 'is-active' : ''} />)}
      </div>
      <div className="printer-device">
        <div className="printer-slot" />
        <div className="receipt-paper">
          <span>MOBILE RECEIPT</span>
          <b>#0184</b>
          <div className="fake-qr">
            {Array.from({ length: 49 }, (_, index) => <i key={index} className={[0, 1, 2, 7, 9, 12, 14, 16, 18, 22, 24, 25, 27, 29, 32, 34, 38, 40, 42, 44, 46, 47, 48].includes(index) ? 'on' : ''} />)}
          </div>
          <small>OFFLINE · VERIFIED</small>
        </div>
      </div>
      <div className="peer-device peer-a"><span /></div>
      <div className="peer-device peer-b"><span /></div>
      <div className="sync-orbit" />
      <div className="scan-beam"><span>VALIDATE</span></div>
      <div className="audit-panel"><span>AUDIT / 0184</span><b>COLLECTED</b><small>PEERS SYNCED</small></div>
    </div>
  )
}

function MrpCaseStudy() {
  const [activeStep, setActiveStep] = useState(mrpSteps[0].id)
  const active = mrpSteps.find((step) => step.id === activeStep)

  const handleStepKeyDown = (event, index) => {
    let nextIndex
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % mrpSteps.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + mrpSteps.length) % mrpSteps.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = mrpSteps.length - 1
    else return

    event.preventDefault()
    const next = mrpSteps[nextIndex]
    setActiveStep(next.id)
    window.requestAnimationFrame(() => document.getElementById(`mrp-tab-${next.id}`)?.focus())
  }

  return (
    <section className="case-study" id="mrp" aria-labelledby="mrp-title">
      <div className="case-intro page-grid">
        <div>
          <p className="eyebrow eyebrow-light">02 / Flagship case study</p>
          <h2 id="mrp-title">MRP-ANDROID</h2>
        </div>
        <p>
          A field receipt system that turns one Android device, a Bluetooth printer,
          and a local network into a resilient collection workflow.
        </p>
        <a className="source-link" href="https://github.com/AsimMerchant/MRP-ANDROID" target="_blank" rel="noreferrer">Inspect source <span aria-hidden="true">↗</span></a>
      </div>

      <div className="mrp-explorer page-grid">
        <div className="mrp-stage">
          <ReceiptGraphic activeStep={activeStep} />
          <p className="stage-caption">A simplified system view · select a step to trace the record.</p>
        </div>
        <div className="mrp-controls">
          <div className="step-tabs" role="tablist" aria-label="MRP system flow">
            {mrpSteps.map((step, index) => (
              <button
                key={step.id}
                id={`mrp-tab-${step.id}`}
                data-step={step.id}
                type="button"
                role="tab"
                aria-selected={activeStep === step.id}
                aria-controls="mrp-step-panel"
                tabIndex={activeStep === step.id ? 0 : -1}
                onClick={() => setActiveStep(step.id)}
                onKeyDown={(event) => handleStepKeyDown(event, index)}
              >
                <span>{step.number}</span>{step.label}
              </button>
            ))}
          </div>
          <div className="step-panel" id="mrp-step-panel" role="tabpanel" aria-labelledby={`mrp-tab-${activeStep}`} tabIndex="0">
            <p>{active.number} / {active.label}</p>
            <h3>{active.title}</h3>
            <p>{active.text}</p>
            <span>{active.meta}</span>
          </div>
        </div>
      </div>

      <div className="evidence-strip page-grid" aria-label="Selected engineering evidence">
        <article>
          <p>RECOVERY</p>
          <h3>Retry the print,<br />not the data entry.</h3>
          <span>The last persisted receipt can be printed again without creating a duplicate record.</span>
        </article>
        <article>
          <p>RESPONSIVENESS</p>
          <h3>Keep hardware work<br />off the UI thread.</h3>
          <span>Bluetooth connection and transmission move through coroutine IO dispatchers.</span>
        </article>
        <article>
          <p>DISTRIBUTED STATE</p>
          <h3>Local-first,<br />not device-only.</h3>
          <span>Peers exchange Room-backed data and reconcile receipt versions over the local network.</span>
        </article>
      </div>
    </section>
  )
}

function Method() {
  return (
    <section className="section method" id="method" aria-labelledby="method-title">
      <div className="section-heading page-grid">
        <p className="eyebrow">03 / How I work now</p>
        <h2 id="method-title">Faster loops.<br /><em>Same accountability.</em></h2>
        <p>I use AI to widen exploration and compress implementation time. Engineering judgment still defines the problem, tests the result, and owns what ships.</p>
      </div>
      <ol className="method-loop page-grid">
        <li><span>01</span><strong>Frame</strong><p>Make constraints and success criteria explicit.</p></li>
        <li><span>02</span><strong>Explore</strong><p>Use agents to research and challenge approaches.</p></li>
        <li><span>03</span><strong>Build</strong><p>Keep changes focused, inspectable, and reversible.</p></li>
        <li><span>04</span><strong>Verify</strong><p>Test behavior, performance, accessibility, and claims.</p></li>
      </ol>
      <div className="capability-line page-grid">
        <span>Embedded C / C++</span>
        <span>RTOS / Linux</span>
        <span>Python / Automation</span>
        <span>Java / React</span>
        <span>Kotlin / Android</span>
        <span>AI-assisted delivery</span>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="contact-inner page-grid">
        <p className="eyebrow eyebrow-light">04 / Contact</p>
        <h2 id="contact-title">Let’s build the next<br /><em>reliable system.</em></h2>
        <a className="contact-email" href="mailto:asimthatsme@gmail.com">asimthatsme@gmail.com <span aria-hidden="true">↗</span></a>
        <div className="contact-links">
          <a href="https://github.com/AsimMerchant" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/asimmerchant/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="/Asim-Merchant-Resume.pdf" target="_blank">Résumé</a>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Evolution />
        <MrpCaseStudy />
        <Method />
        <Contact />
      </main>
      <footer><Mark /><span>© {new Date().getFullYear()} · Engineered with intent</span></footer>
    </>
  )
}
