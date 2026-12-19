export default function Completeness({ value = 0, size = 64 }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 80 ? '#16a34a' : value >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="ring" style={{ width: size, height: size }} title={`Brief is ${value}% complete`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e5e9f2" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="6" fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      <span style={{ fontSize: size / 4.2 }}>{value}%</span>
    </div>
  );
}
