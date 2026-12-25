import React, { useContext, createContext, useEffect, useRef } from 'react'
import katex from 'katex'
import { X, ChevronDown, Inbox, Search, Check } from 'lucide-react'
import { pathOf } from './documents.js'
export const Ctx = createContext(null)
export const useBank = () => useContext(Ctx)
export const levels = ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao']
export const types = { essay: 'Tự luận', mc: 'Trắc nghiệm', short: 'Trả lời ngắn' }
export const states = {
  draft: 'Chờ duyệt',
  approved: 'Đã duyệt',
  blocked: 'Tạm ngưng',
  trash: 'Thùng rác',
}
export const gradeList = Array.from({ length: 7 }, (_, i) => ['g' + (i + 6), 'Lớp ' + (i + 6)])
export const fmt = (n) => n?.toLocaleString('vi-VN')
export const find = (items, id) => items.find((t) => t.id === id)
export const norm = (s) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
export function Rich({ text }) {
  return (
    <span className="rich">
      {String(text || '')
        .split(/(\$[^$\n]+\$)/g)
        .map((part, i) => {
          if (i % 2 === 0) return part
          try {
            return (
              <span
                key={i}
                dangerouslySetInnerHTML={{
                  __html: katex.renderToString(part.slice(1, -1), {
                    output: 'html',
                    trust: false,
                    maxSize: 8,
                    maxExpand: 200,
                    strict: 'ignore',
                  }),
                }}
              />
            )
          } catch {
            return (
              <span key={i} className="invalid">
                {part}
              </span>
            )
          }
        })}
    </span>
  )
}
export function Btn({ icon: I, kind = '', className = '', children, ...props }) {
  return (
    <button type="button" className={`btn ${kind} ${className}`} {...props}>
      {I && <I size={17} />}
      {children}
    </button>
  )
}
export function Icon({ icon: I, title, ...props }) {
  return (
    <button type="button" className="icon" aria-label={title} title={title} {...props}>
      <I size={18} />
    </button>
  )
}
export function Panel({ title, extra, children, cls = '' }) {
  return (
    <section className={'panel ' + cls}>
      {title && (
        <div className="paneltop">
          <h2>{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}
export function Head({ title, sub, children }) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function Tag({ state }) {
  return (
    <span className={'tag ' + state}>
      <i />
      {states[state]}
    </span>
  )
}
export function Modal({ close, title, children, wide = false }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="paneltop">
        <h2>{title}</h2>
        <Icon icon={X} title="Đóng" onClick={close} />
      </div>
      <div className="pad stack">{children}</div>
    </dialog>
  )
}
export function Field({ label, children, cls = '' }) {
  return (
    <label className={'field ' + cls}>
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Select({ value, onChange, items, first, aria, disabled }) {
  return (
    <span className="select">
      <select
        aria-label={aria}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {first && <option value="">{first}</option>}
        {items.map(([v, l]) => (
          <option value={v} key={v}>
            {l}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </span>
  )
}
export function Grade({ value, onChange, all = false }) {
  return (
    <Select
      aria="Khối lớp"
      value={value}
      items={gradeList}
      first={all ? 'Tất cả lớp' : null}
      onChange={onChange}
    />
  )
}
export function Topic({ value, onChange, grade, all = false }) {
  const { s } = useBank()
  const paths = s.nodes
    .map((n) => [n.id, pathOf(s.nodes, n.id)])
    .filter(([, p]) => !grade || p[0].id === grade)
    .map(([id, p]) => [id, p.map((t) => t.name).join(' › ')])
    .sort((a, b) => a[1].localeCompare(b[1], 'vi', { numeric: true }))
  return (
    <Select
      aria="Thư mục kiến thức"
      value={value}
      items={paths}
      first={all ? 'Tất cả dạng toán' : null}
      onChange={onChange}
    />
  )
}
export function Level({ value, onChange, all = false }) {
  return (
    <Select
      aria="Mức độ"
      value={value}
      items={levels.map((l, i) => [i, l])}
      first={all ? 'Mọi mức độ' : null}
      onChange={(v) => onChange(v === '' ? '' : Number(v))}
    />
  )
}
export function Type({ value, onChange, all = false }) {
  return (
    <Select
      aria="Hình thức"
      value={value}
      items={Object.entries(types)}
      first={all ? 'Mọi hình thức' : null}
      onChange={onChange}
    />
  )
}
export function SearchBox({ value, onChange, placeholder = 'Tìm theo nội dung, mã câu hỏi…' }) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox size={33} />
      {children}
    </div>
  )
}
export function Tick({ value, onChange, children }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  )
}
export function FormButtons({ close, label }) {
  return (
    <div className="row end">
      <Btn onClick={close}>Hủy</Btn>
      <Btn type="submit" kind="primary" icon={Check}>
        {label}
      </Btn>
    </div>
  )
}
