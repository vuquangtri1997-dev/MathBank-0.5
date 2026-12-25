import React from 'react'
import { BookOpenCheck, FileText, ArrowRight, LibraryBig } from 'lucide-react'
import { Btn, Panel, Empty, useBank } from './ui.jsx'
export const stamp = (date) =>
  new Date(date).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  })
export const result = (row) =>
  !row.submitted
    ? 'Chưa nộp'
    : row.total
      ? 'Đúng ' + row.correct + '/' + row.total + ' câu trắc nghiệm'
      : 'Đã nộp · Tự đối chiếu'
export function TeacherHome() {
  const { s, go, scope, user } = useBank()
  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h1>Xin chào, {user.name}!</h1>
          <p>
            {scope === 'demo' ? 'Kho thực hành' : 'Kho chính'} có {s.questions.length} câu được chia
            sẻ. Tra cứu tài liệu hoặc tạo đề theo ma trận của bạn.
          </p>
          <div className="row">
            <Btn kind="primary" icon={BookOpenCheck} onClick={() => go('build')}>
              Tạo đề thi
            </Btn>
            <Btn icon={LibraryBig} onClick={() => go('shared')}>
              Kho chung
            </Btn>
            <Btn onClick={() => go('build/sample')}>Tải đề mẫu</Btn>
          </div>
        </div>
        <img src="/geometry.svg" alt="" />
      </section>
      <Panel title="Đề của tôi" extra={<a href="#exams">Xem tất cả</a>}>
        {!s.exams.length ? (
          <Empty>Chưa có đề nào trong kho này. Chọn Tạo đề thi để bắt đầu.</Empty>
        ) : (
          s.exams.slice(0, 6).map((e) => (
            <div className="row pad divider library" key={e.id}>
              <span className="tile">
                <FileText size={21} />
              </span>
              <div>
                <h3>{e.name}</h3>
                <p>
                  {e.ids.length} câu · {e.minutes} phút {e.invalid ? '· Đã ngừng sử dụng' : ''}
                </p>
              </div>
              <div className="push">
                <Btn onClick={() => go('exams/' + e.id)}>
                  Xem đề <ArrowRight size={15} />
                </Btn>
              </div>
            </div>
          ))
        )}
      </Panel>
    </div>
  )
}
