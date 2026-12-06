import type { ProjectVisual as ProjectVisualType } from "@/lib/data";

const outreachRows = [
  { file: "candidates_001.csv", state: "QUEUED", tone: "muted" },
  { file: "candidates_002.csv", state: "GENERATING", tone: "live" },
  { file: "candidates_003.csv", state: "DISPATCHED", tone: "done" },
] as const;

const waveform = Array.from({ length: 44 }, (_, index) => {
  const height = 14 + Math.abs(Math.sin(index * 1.37 + 0.6)) * 64;
  return Math.round(height);
});

function OutreachVisual() {
  return (
    <div className="viz viz--outreach">
      <div className="viz-window">
        <div className="viz-window__bar">
          <span className="viz-window__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="viz-window__title">outreach_engine / run_024</span>
          <span className="viz-window__live">
            <span className="viz-pulse" /> LIVE
          </span>
        </div>
        <div className="viz-window__body">
          <div className="outreach-summary">
            <div>
              <span className="viz-label">INPUT</span>
              <strong>candidates.xlsx</strong>
            </div>
            <div>
              <span className="viz-label">SEQUENCE</span>
              <strong>AI_GEN_V2</strong>
            </div>
            <div>
              <span className="viz-label">QUEUE</span>
              <strong className="is-red">84 / 120</strong>
            </div>
          </div>

          <div className="outreach-table">
            {outreachRows.map((row, index) => (
              <div className="outreach-row" key={row.file}>
                <span className="outreach-row__index">
                  0{index + 1}
                </span>
                <span className="outreach-row__file">{row.file}</span>
                <span className={`outreach-row__state is-${row.tone}`}>
                  {row.state}
                </span>
                <span className="outreach-row__bar" aria-hidden="true">
                  <i style={{ width: `${74 - index * 18}%` }} />
                </span>
              </div>
            ))}
          </div>

          <div className="outreach-progress">
            <div className="outreach-progress__meta">
              <span>DISPATCH PROGRESS</span>
              <span>70%</span>
            </div>
            <div className="outreach-progress__track">
              <span style={{ width: "70%" }} />
            </div>
          </div>

          <div className="outreach-footer">
            <span>LANGGRAPH / NODE: DISPATCH</span>
            <span className="outreach-footer__status">
              <span className="viz-pulse" /> RUNNING
            </span>
          </div>
        </div>
      </div>
      <span className="viz-chip viz-chip--a">FASTAPI · 200 OK</span>
      <span className="viz-chip viz-chip--b">PERSONALIZED × 120</span>
    </div>
  );
}

function ConfigVisual() {
  return (
    <div className="viz viz--config">
      <div className="terminal">
        <div className="terminal__bar">
          <span>config_watcher — zsh</span>
          <span className="terminal__meta">DOCKER</span>
        </div>
        <div className="terminal__body">
          <p>
            <span className="terminal__prompt">$</span> php spark config:watch
          </p>
          <p className="terminal__dim">[boot] watching ./app/Config</p>
          <p>
            <span className="terminal__ok">[ok]</span> queue worker-01 online
          </p>
          <p>
            <span className="terminal__warn">[diff]</span> database.php changed
          </p>
          <p className="terminal__dim">[job] snapshot → sqlite:config_log</p>
          <p>
            <span className="terminal__ok">[200]</span> webhook delivered in 84ms
          </p>
          <p className="terminal__cursor">
            <span className="terminal__prompt">$</span>
            <span className="terminal__caret" />
          </p>
        </div>
        <div className="terminal__footer">
          <span>
            <i className="status-led status-led--green" /> WATCHER ACTIVE
          </span>
          <span>4 EVENTS / 1H</span>
        </div>
      </div>
      <span className="viz-chip viz-chip--b">SQLITE · QUEUE</span>
    </div>
  );
}

function PortfolioVisual() {
  return (
    <div className="viz viz--agents">
      <div className="agent-window">
        <div className="viz-window__bar">
          <span className="viz-window__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="viz-window__title">portfolio / render_pipeline</span>
          <span className="viz-window__live">
            <span className="viz-pulse" /> LIVE
          </span>
        </div>

        <div className="agent-body">
          <svg
            className="agent-graph"
            viewBox="0 0 360 178"
            role="presentation"
            aria-hidden="true"
          >
            <path d="M76 89 H106" className="agent-edge" />
            <path d="M168 89 H198" className="agent-edge" />
            <path d="M254 89 H284" className="agent-edge" />
            <path
              d="M137 68 C152 40 182 38 206 72"
              className="agent-edge agent-edge--dash"
            />
            <path
              d="M226 106 C244 136 272 136 298 106"
              className="agent-edge agent-edge--dash"
            />

            <rect x="14" y="72" width="62" height="34" className="agent-node" />
            <rect
              x="106"
              y="68"
              width="62"
              height="42"
              className="agent-node agent-node--red"
            />
            <rect x="198" y="72" width="56" height="34" className="agent-node" />
            <rect x="284" y="72" width="62" height="34" className="agent-node" />

            <text x="45" y="88" textAnchor="middle" className="agent-node__text">
              HERO
            </text>
            <text x="45" y="100" textAnchor="middle" className="agent-node__sub">
              SHADER
            </text>
            <text x="137" y="86" textAnchor="middle" className="agent-node__text">
              3D FLIPBOOK
            </text>
            <text x="137" y="99" textAnchor="middle" className="agent-node__sub">
              SCROLL / BEND
            </text>
            <text x="226" y="88" textAnchor="middle" className="agent-node__text">
              GLSL
            </text>
            <text x="226" y="100" textAnchor="middle" className="agent-node__sub">
              SEAMS
            </text>
            <text x="315" y="88" textAnchor="middle" className="agent-node__text">
              MOBILE
            </text>
            <text x="315" y="100" textAnchor="middle" className="agent-node__sub">
              STACK
            </text>

            <circle cx="137" cy="89" r="2.4" className="agent-pulse" />
            <circle
              cx="226"
              cy="89"
              r="2"
              className="agent-pulse agent-pulse--delay"
            />
          </svg>

          <div className="agent-meta">
            <div>
              <span>RENDER</span>
              <strong>60 FPS / WEBGL</strong>
            </div>
            <div>
              <span>BUNDLE</span>
              <strong>LAZY + CSP</strong>
            </div>
            <div>
              <span>STATE</span>
              <strong className="is-red">LIVE / 2026</strong>
            </div>
          </div>
        </div>

        <div className="agent-foot">
          <span>NEXT.JS · R3F / GSAP</span>
          <span>
            <i className="status-led status-led--green" /> RENDER LIVE
          </span>
        </div>
      </div>

      <span className="viz-chip viz-chip--a">WEBGL · SHADER</span>
      <span className="viz-chip viz-chip--b">RESPONSIVE · STICKY</span>
    </div>
  );
}

function ClipVisual() {
  return (
    <div className="viz viz--clip">
      <div className="clip-window">
        <div className="clip-window__head">
          <span className="clip-window__title">clip_forge / studio</span>
          <span className="clip-window__badge">VOICE AI</span>
        </div>
        <div className="clip-preview">
          <div className="clip-preview__frame">
            <span className="clip-preview__index">04</span>
            <span className="clip-preview__subtitle">
              &ldquo;Let&rsquo;s walk through the architecture.&rdquo;
            </span>
            <span className="clip-preview__langs">
              <i>EN</i>
              <i>HI</i>
              <i>ES</i>
            </span>
          </div>
        </div>
        <div className="clip-wave" aria-hidden="true">
          {waveform.map((height, index) => (
            <span
              key={index}
              style={{ height: `${height}%` }}
              className={index < 30 ? "is-played" : ""}
            />
          ))}
          <i className="clip-playhead" />
        </div>
        <div className="clip-timeline">
          <span className="is-active">00:00</span>
          <span>SUBTITLES / AUTO</span>
          <span>00:48</span>
        </div>
      </div>
      <span className="viz-chip viz-chip--b">REPURPOSE → TRANSCRIBE → CAPTION</span>
    </div>
  );
}

function PredictiveVisual() {
  return (
    <div className="viz viz--predictive">
      <div className="predict-window">
        <div className="predict-head">
          <span>PREDICTIVE_MAINT / MODEL VIEW</span>
          <span className="predict-head__badge">XGB</span>
        </div>
        <div className="predict-chart">
          <svg
            viewBox="0 0 340 140"
            role="presentation"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <line x1="0" y1="116" x2="340" y2="116" />
            <line x1="0" y1="70" x2="340" y2="70" />
            <line x1="0" y1="24" x2="340" y2="24" />
            <path
              className="predict-line"
              d="M0 106 L34 96 L68 100 L102 76 L136 84 L170 58 L204 66 L238 38 L272 50 L306 24 L340 32"
            />
            <path
              className="predict-area"
              d="M0 106 L34 96 L68 100 L102 76 L136 84 L170 58 L204 66 L238 38 L272 50 L306 24 L340 32 L340 120 L0 120 Z"
            />
            <circle className="predict-point" cx="306" cy="24" r="3.5" />
          </svg>
          <span className="predict-axis">0</span>
          <span className="predict-axis predict-axis--end">T+48H</span>
        </div>
        <div className="predict-bars">
          {[
            { label: "VIBRATION", value: 86 },
            { label: "TEMP", value: 62 },
            { label: "TORQUE", value: 41 },
          ].map((feature) => (
            <div className="predict-bar" key={feature.label}>
              <span>{feature.label}</span>
              <i>
                <b style={{ width: `${feature.value}%` }} />
              </i>
              <em>{feature.value}</em>
            </div>
          ))}
        </div>
        <div className="predict-foot">
          <span>RF / XGBOOST</span>
          <span>CONFIDENCE SLOT</span>
        </div>
      </div>
    </div>
  );
}

const financeRows = [
  { date: "01 JUN", category: "Groceries", amount: "₹2,480" },
  { date: "04 JUN", category: "Transport", amount: "₹1,150" },
  { date: "09 JUN", category: "Software", amount: "₹3,200" },
  { date: "14 JUN", category: "Dining", amount: "₹1,860" },
] as const;

function FinanceVisual() {
  return (
    <div className="viz viz--finance">
      <div className="viz-window">
        <div className="viz-window__bar">
          <span className="viz-window__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="viz-window__title">expense_tracker.gsheet</span>
          <span className="viz-window__live">
            <span className="viz-pulse" /> SHARED
          </span>
        </div>
        <div className="viz-window__body">
          <div className="finance-summary">
            <div>
              <span className="viz-label">MONTH</span>
              <strong>JUN 2026</strong>
            </div>
            <div>
              <span className="viz-label">SPENT</span>
              <strong className="is-red">₹48,250</strong>
            </div>
            <div>
              <span className="viz-label">LEFT</span>
              <strong>₹11,750</strong>
            </div>
          </div>

          <div className="finance-sheet">
            <div className="finance-sheet__head">
              <span>DATE</span>
              <span>CATEGORY</span>
              <span>AMOUNT</span>
            </div>
            {financeRows.map((row) => (
              <div className="finance-sheet__row" key={row.date}>
                <span>{row.date}</span>
                <span>{row.category}</span>
                <span>{row.amount}</span>
              </div>
            ))}
          </div>

          <div className="finance-budget">
            <div className="finance-budget__meta">
              <span>BUDGET USED</span>
              <span>80%</span>
            </div>
            <div className="finance-budget__track">
              <span style={{ width: "80%" }} />
            </div>
          </div>

          <div className="finance-foot">
            <span>SUMIFS / QUERY</span>
            <span>PIVOT → INSIGHT</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProjectVisual({ visual }: { visual: ProjectVisualType }) {
  switch (visual) {
    case "outreach":
      return <OutreachVisual />;
    case "config":
      return <ConfigVisual />;
    case "finance":
      return <FinanceVisual />;
    case "portfolio":
      return <PortfolioVisual />;
    case "clip":
      return <ClipVisual />;
    case "predictive":
      return <PredictiveVisual />;
    default:
      return null;
  }
}
