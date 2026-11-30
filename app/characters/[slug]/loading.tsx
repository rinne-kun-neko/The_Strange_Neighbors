export default function Loading() {
  return (
    <main
      aria-live="polite"
      aria-label="読み込み中"
      style={{
        minHeight: '100svh',
        display: 'grid',
        alignItems: 'end',
        padding: '0 10px 32px',
        background: 'var(--bg)',
        color: 'var(--fg)',
      }}
    >
      <div>
        <div style={{ height: '4px', width: '100%', background: 'var(--fg)', transformOrigin: 'left', animation: 'nowLoadingBar 1.1s ease-in-out infinite alternate' }} />
        <span style={{ display: 'block', marginTop: '8px', fontSize: '12px', letterSpacing: '.12em' }}>now loading</span>
      </div>
      <style>{'@keyframes nowLoadingBar{from{transform:scaleX(.12)}to{transform:scaleX(1)}}'}</style>
    </main>
  )
}
