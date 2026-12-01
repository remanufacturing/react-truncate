import React, { useEffect, useMemo, useState } from 'react'
import {
  TruncateGroup,
  CssTruncate,
  MiddleTruncate,
  ShowMore,
  Truncate,
} from '../../src'

const LONG_TEXT =
  'This sentence keeps going so the component must clamp it safely. This extra copy ensures the browser truncates it in a narrow box.'
const SHOW_MORE_TEXT =
  'ShowMore should reveal the hidden text after interaction and allow collapsing again without leaving the browser page.'
const ZH_SHOW_MORE_TEXT =
  '显示更多组件在中文内容下也应该能正确展开和收起，并且不应该因为没有空格分词而出现异常的裁剪结果。为了稳定触发折叠状态，这里补充一段更长的中文文本。'
const BREAK_ALL_TEXT =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.repeat(5)
const WRAPPING_CASES = [
  {
    id: 'mixed',
    text: LONG_TEXT + ZH_SHOW_MORE_TEXT + LONG_TEXT,
    className: undefined,
  },
  { id: 'chinese-default', text: ZH_SHOW_MORE_TEXT, className: undefined },
  { id: 'break-all', text: BREAK_ALL_TEXT, className: 'break-all' },
  { id: 'break-all-words', text: LONG_TEXT.repeat(3), className: 'break-all' },
]
const FILE_NAME = 'Quarterly-operating-report-final-reviewed-version-2026.pdf'
const ZH_FILE_NAME = '客户合同归档最终审核版本-2026.pdf'
const RESIZE_TEXT =
  'Resizing the container should force truncation to recalculate and produce a shorter visible result in the narrow state.'
const INLINE_CHINESE_RICH_TEXT = (
  <>
    从前有座山，山上有座庙，庙里有个老和尚，老和尚一边讲故事，一边指向
    <a
      href="https://truncate.js.org"
      className="underline"
      rel="noopener noreferrer"
      target="_blank"
    >
      文档链接
    </a>
    ，还强调这是
    <span className="font-semibold" style={{ color: '#0ea5e9' }}>
      重点样式文本
    </span>
    。故事继续讲下去：从前有座山，山上有座庙，庙里有个老和尚，老和尚又提到了
    <a
      href="https://www.google.bg/"
      title="Google"
      rel="noopener noreferrer"
      target="_blank"
    >
      更多内容
    </a>
    ，然后继续讲从前有座山、山上有座庙、庙里有个老和尚的故事，让这段内容足够长，以便稳定触发裁剪并比较
    preserveMarkup 开关前后的折叠高度。
  </>
)

const STYLE_AWARE_RICH_TEXT = (
  <>
    这是普通文字，接着是
    <a
      href="https://truncate.js.org"
      className="underline"
      rel="noopener noreferrer"
      target="_blank"
    >
      文档链接
    </a>
    ，以及
    <span
      style={{
        color: '#0ea5e9',
        fontWeight: 900,
        letterSpacing: '0.18em',
        paddingInline: '8px',
      }}
    >
      加宽样式片段
    </span>
    ，后面再接上一段足够长的说明文字，用来稳定触发 preserveMarkup
    在样式感知测量上的回归场景。
  </>
)

const sectionStyle: React.CSSProperties = {
  display: 'grid',
  gap: '8px',
}

const boxStyle: React.CSSProperties = {
  border: '1px solid #d4d4d8',
  borderRadius: '8px',
  padding: '12px',
  background: '#fff',
}

export const App: React.FC = () => {
  const [groupClicks, setGroupClicks] = useState(0)
  const [groupResult, setGroupResult] = useState('')
  const [cssExpanded, setCssExpanded] = useState(false)
  const [cssClamped, setCssClamped] = useState(false)
  const [ready, setReady] = useState(false)
  const [showMoreState, setShowMoreState] = useState<'collapsed' | 'expanded'>(
    'collapsed',
  )
  const [zhShowMoreState, setZhShowMoreState] = useState<
    'collapsed' | 'expanded'
  >('collapsed')
  const [resizeWidth, setResizeWidth] = useState(240)

  useEffect(() => {
    setReady(true)
  }, [])

  const resizeStyle = useMemo<React.CSSProperties>(
    () => ({ width: `${resizeWidth}px` }),
    [resizeWidth],
  )

  return (
    <main
      style={{
        padding: '24px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        color: '#18181b',
        display: 'grid',
        gap: '20px',
        lineHeight: 1.5,
      }}
    >
      <style>{'.break-all { word-break: break-all; }'}</style>
      <h1>Issue #37 — word-break: break-all</h1>
      <p>
        每组先显示修复后的折叠效果，再显示浏览器原生全文换行，方便对照。可点击
        Expand / Collapse 展开和收起。
      </p>
      <h2>指定宽度：120px，最多 3 行</h2>
      <div data-testid="native-explicit-width" style={{ width: 400 }}>
        <Truncate lines={3} width={120} className="break-all">
          {BREAK_ALL_TEXT}
        </Truncate>
      </div>
      <div
        data-testid="native-explicit-reference"
        className="break-all"
        style={{ width: 120 }}
      >
        {BREAK_ALL_TEXT}
      </div>
      <h2>短文本与手动换行</h2>
      <div data-testid="native-short" style={{ width: 240 }}>
        <ShowMore lines={3} className="break-all">
          <strong>Hello</strong>
          <br />
          World
        </ShowMore>
      </div>
      {WRAPPING_CASES.map(({ id, text, className }) => (
        <section key={id} style={sectionStyle}>
          <h2>{id}</h2>
          <p>修复后：最多 3 行</p>
          <div data-testid={`${id}-actual`} style={{ width: resizeWidth }}>
            <ShowMore lines={3} className={className}>
              {text}
            </ShowMore>
          </div>
          <p>浏览器原生全文换行参考</p>
          <div
            data-testid={`${id}-native`}
            className={className}
            style={{ width: resizeWidth }}
          >
            {text}
          </div>
        </section>
      ))}
      <div
        data-testid="container-only-resize"
        style={{ width: 360, lineHeight: '24px' }}
      >
        <ShowMore lines={3}>{LONG_TEXT.repeat(4)}</ShowMore>
      </div>
      <button
        onClick={async () => {
          const font = new FontFace(
            'LateAudit',
            'local("Arial"), local("Liberation Sans")',
            { sizeAdjust: '160%' },
          )
          document.fonts.add(font)
          await document.fonts.load('16px LateAudit')
        }}
      >
        加载较宽字体
      </button>
      {['normal', 'uppercase', 'padding', 'font', 'explicit'].map((id) => (
        <section key={id}>
          <div
            data-testid={`measure-${id}`}
            style={{
              width: 220,
              boxSizing: 'border-box',
              padding: id === 'padding' ? '16px' : 0,
              border: id === 'padding' ? '3px solid #aaa' : undefined,
              font: '16px Arial',
              lineHeight: '24px',
              fontFamily: id === 'font' ? 'LateAudit, Arial' : 'Arial',
              textTransform: id === 'uppercase' ? 'uppercase' : undefined,
            }}
          >
            <Truncate lines={2} width={id === 'explicit' ? 120 : 0}>
              {LONG_TEXT.repeat(3)}
            </Truncate>
          </div>
        </section>
      ))}
      <div
        data-testid="measure-middle"
        style={{
          width: 160,
          font: '16px Arial',
          textTransform: 'uppercase',
          lineHeight: '24px',
        }}
      >
        <MiddleTruncate end={4}>{FILE_NAME}</MiddleTruncate>
      </div>
      <h1>不可拆分内容组</h1>
      <p>每个按钮完整显示；拖动容器宽度时，自动显示剩余数量。</p>
      <div
        data-testid="group-box"
        style={{
          width: 320,
          resize: 'horizontal',
          overflow: 'auto',
          border: '1px solid #ccc',
        }}
      >
        <TruncateGroup
          lines={2}
          ellipsis={({ hiddenCount }) => <button>还有 {hiddenCount} 项</button>}
          onTruncate={({ visibleCount, hiddenCount }) =>
            setGroupResult(`${visibleCount}/${hiddenCount}`)
          }
        >
          {Array.from({ length: 12 }, (_, index) => (
            <button
              key={index}
              onClick={() => setGroupClicks((value) => value + 1)}
            >
              标签项目 {index + 1}
            </button>
          ))}
        </TruncateGroup>
      </div>
      <p data-testid="group-result">{groupResult}</p>
      <p data-testid="group-clicks">{groupClicks}</p>
      <div data-testid="group-oversized" style={{ width: 80 }}>
        <TruncateGroup ellipsis="More items hidden">
          <span style={{ display: 'inline-block', width: 500 }}>
            Oversized item
          </span>
        </TruncateGroup>
      </div>
      <div data-testid="group-empty">
        <TruncateGroup>{[]}</TruncateGroup>
      </div>
      <div data-testid="group-disabled" style={{ width: 80 }}>
        <TruncateGroup lines={0}>
          {['First item', 'Second item', 'Third item']}
        </TruncateGroup>
      </div>
      <h1>CSS 轻量裁剪</h1>
      <section
        style={{ width: 300, lineHeight: '24px' }}
        data-testid="css-example"
      >
        <CssTruncate
          lines={3}
          expanded={cssExpanded}
          onClampChange={setCssClamped}
        >
          {LONG_TEXT.repeat(3)}
        </CssTruncate>
        <button onClick={() => setCssExpanded(!cssExpanded)}>
          {cssExpanded ? '收起 CSS 文本' : '展开 CSS 文本'}
        </button>
        <p data-testid="css-state">{String(cssClamped)}</p>
      </section>
      <div data-testid="e2e-ready">{String(ready)}</div>
      {(['character', 'word'] as const).map((truncateAt) => (
        <section key={truncateAt}>
          <div data-testid={`word-${truncateAt}`} style={{ width: 180 }}>
            <ShowMore lines={2} truncateAt={truncateAt}>
              {LONG_TEXT}
            </ShowMore>
          </div>
          <div data-testid={`word-markup-${truncateAt}`} style={{ width: 180 }}>
            <Truncate lines={2} truncateAt={truncateAt} preserveMarkup>
              <strong>This sentence</strong> keeps going so the component must
              clamp it safely and preserve complete words.
            </Truncate>
          </div>
        </section>
      ))}

      <section style={sectionStyle}>
        <h2>Truncate</h2>
        <div
          data-testid="truncate-example"
          style={{ ...boxStyle, width: '180px' }}
        >
          <Truncate lines={2}>{LONG_TEXT}</Truncate>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>ShowMore</h2>
        <div style={{ ...boxStyle, width: '210px' }}>
          <div data-testid="show-more-state">{showMoreState}</div>
          <div data-testid="show-more-example">
            <ShowMore
              lines={2}
              more="Expand"
              less="Collapse"
              onToggle={(expanded) =>
                setShowMoreState(expanded ? 'expanded' : 'collapsed')
              }
            >
              {SHOW_MORE_TEXT}
            </ShowMore>
          </div>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Chinese ShowMore</h2>
        <div style={{ ...boxStyle, width: '210px' }}>
          <div data-testid="zh-show-more-state">{zhShowMoreState}</div>
          <div data-testid="zh-show-more-example">
            <ShowMore
              lines={2}
              more="展开"
              less="收起"
              separator=""
              onToggle={(expanded) =>
                setZhShowMoreState(expanded ? 'expanded' : 'collapsed')
              }
            >
              {ZH_SHOW_MORE_TEXT}
            </ShowMore>
          </div>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>MiddleTruncate</h2>
        <div
          data-testid="middle-example"
          style={{ ...boxStyle, width: '220px' }}
        >
          <MiddleTruncate end={4}>{FILE_NAME}</MiddleTruncate>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Chinese MiddleTruncate</h2>
        <div
          data-testid="zh-middle-example"
          style={{ ...boxStyle, width: '220px' }}
        >
          <MiddleTruncate end={4} separator="">
            {ZH_FILE_NAME}
          </MiddleTruncate>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Resize</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={() => setResizeWidth(120)}>
            Set narrow
          </button>
          <button type="button" onClick={() => setResizeWidth(240)}>
            Set wide
          </button>
        </div>
        <div data-testid="resize-width">{resizeWidth}</div>
        <div
          data-testid="resize-example"
          style={{ ...boxStyle, ...resizeStyle }}
        >
          <Truncate lines={2}>{RESIZE_TEXT}</Truncate>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Chinese preserve markup</h2>
        <div
          style={{
            display: 'grid',
            gap: '12px',
            gridTemplateColumns: '1fr 1fr',
          }}
        >
          <div
            data-testid="zh-show-more-plain"
            style={{ ...boxStyle, width: '220px' }}
          >
            <ShowMore lines={3} separator="">
              {INLINE_CHINESE_RICH_TEXT}
            </ShowMore>
          </div>

          <div
            data-testid="zh-show-more-markup"
            style={{ ...boxStyle, width: '220px' }}
          >
            <ShowMore lines={3} separator="" preserveMarkup>
              {INLINE_CHINESE_RICH_TEXT}
            </ShowMore>
          </div>
        </div>
      </section>

      <section style={sectionStyle}>
        <h2>Style-aware preserve markup</h2>
        <div
          style={{
            display: 'grid',
            gap: '12px',
            gridTemplateColumns: '1fr 1fr',
          }}
        >
          <div
            data-testid="style-aware-plain"
            style={{ ...boxStyle, width: '220px', lineHeight: '24px' }}
          >
            <ShowMore lines={3} separator="">
              {STYLE_AWARE_RICH_TEXT}
            </ShowMore>
          </div>

          <div
            data-testid="style-aware-markup"
            style={{ ...boxStyle, width: '220px', lineHeight: '24px' }}
          >
            <ShowMore lines={3} separator="" preserveMarkup>
              {STYLE_AWARE_RICH_TEXT}
            </ShowMore>
          </div>
        </div>
      </section>
    </main>
  )
}
