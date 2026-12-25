import { snapshot } from '../server/learning.mjs'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { mkdtempSync, readFileSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'
import { initial } from '../server/seed.mjs'

test('Phân quyền qua HTTP và lưu bài trên SQLite', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mathbank-test-'))
  const file = join(dir, 'Tai-khoan-ban-dau.txt')
  // Kho có sẵn của 0.2
  const db = new DatabaseSync(join(dir, 'mathbank.sqlite'))
  db.exec('CREATE TABLE workspaces(scope TEXT PRIMARY KEY, revision INTEGER, body TEXT)')
  const original = initial(false)
  original.nodes.push({ id: 'special', name: 'Dữ liệu cần giữ', desc: '', parent: 'g7' })
  db.prepare("INSERT INTO workspaces VALUES ('main',20,?)").run(JSON.stringify(original))
  db.close()
  const probe = createServer()
  probe.listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  let child
  const start = async () => {
    child = spawn(process.execPath, ['server/index.mjs'], {
      env: { ...process.env, PORT: String(port), MATHBANK_DATA: dir, OPENAI_API_KEY: '' },
    })
    await new Promise((resolve, reject) => {
      child.stdout.on('data', (line) => {
        if (line.toString().includes('MathBank đang chạy')) resolve()
      })
      child.once('exit', () => reject(Error('Không thể chạy máy chủ kiểm thử')))
    })
  }
  const stop = async () => {
    if (child?.exitCode === null && child.signalCode === null) {
      child.kill()
      await once(child, 'exit')
    }
  }
  t.after(async () => {
    await stop()
    rmSync(dir, { recursive: true, force: true })
  })
  const call = async (path, token = '', data = null, expected = 200) => {
    const response = await fetch('http://127.0.0.1:' + port + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-MathBank': '1',
        'X-MathBank-Session': token,
      },
      body: data ? JSON.stringify(data) : undefined,
    })
    assert.equal(
      response.status,
      expected,
      path + ' ' + (data?.action || 'GET') + ' có trạng thái ' + response.status,
    )
    return response.json()
  }
  const login = (username, password, expected) =>
    call('/auth', '', { action: 'login', username, password }, expected)
  const demo = '/api?scope=demo'
  const main = '/api?scope=main'
  const accounts = '/accounts'
  const saved = {}
  const activate = async (username, password) => {
    const { token, user } = await login(username, password)
    assert.equal(user.mustChange, true)
    assert.ok(!user.passwordHash)
    await call(demo, token, null, 403)
    await call('/tasks', token, null, 403)
    await call(accounts, token, null, 403)
    const newPassword = randomBytes(14).toString('hex')
    const result = await call('/auth', token, { action: 'password', password, newPassword })
    assert.equal(result.user.mustChange, false)
    await call('/auth', token, null, 401)
    saved[username] = newPassword
    return result.token
  }
  await start()
  const contents = readFileSync(file, 'utf8')
  const secrets = Object.fromEntries(
    [...contents.matchAll(/Tên đăng nhập: (\w+)\nMật khẩu tạm: (\S+)/g)].map(([, user, pw]) => [
      user,
      pw,
    ]),
  )
  let admin, teacher, student, other, teacher2, exam, taskId, question, revision
  await t.test('Nâng cấp giữ nguyên kho và yêu cầu đổi mật khẩu ban đầu', async () => {
    assert.equal(new Set(Object.values(secrets)).size, 3)
    if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
    for (const path of [main, demo, accounts, '/tasks']) await call(path, '', null, 401)
    await call('/data/Tai-khoan-ban-dau.txt', '', null, 404)
    await call('/Tai-khoan-ban-dau.txt', '', null, 404)
    admin = await activate('quanly', secrets.quanly)
    teacher = await activate('giaovien', secrets.giaovien)
    student = await activate('hocsinh', secrets.hocsinh)
    const data = await call(main, admin)
    assert.equal(data.revision, 20)
    assert.deepEqual(data.state, original)
    await login('quanly', secrets.quanly, 400)
  })
  await t.test('Chỉ quản lý được cấp tài khoản và không thể tự khóa', async () => {
    const { accounts: people } = await call(accounts, admin)
    assert.equal(people.length, 3)
    assert.ok(people.every((a) => !a.passwordHash && !a.password))
    await call(accounts, admin, { action: 'lock', id: people[0].id, locked: true }, 403)
    const create = (role, username) => ({
      action: 'create',
      role,
      username,
      name: 'Người dùng thử',
    })
    await call(accounts, admin, create('admin', 'owner2'), 400)
    await call(accounts, teacher, create('student', 'other'), 403)
    await call(accounts, student, null, 403)
    for (const [role, name] of [
      ['teacher', 'gv2'],
      ['student', 'hs2'],
    ]) {
      const { temporaryPassword } = await call(accounts, admin, create(role, name))
      const tok = await activate(name, temporaryPassword.password)
      if (role === 'teacher') teacher2 = tok
      else other = tok
    }
    await call(accounts, admin, create('student', 'HS2'), 400)
  })
  await t.test('Giáo viên chỉ soạn đề của mình từ nguồn được duyệt', async () => {
    const bank = await call(demo, teacher)
    revision = bank.revision
    assert.equal(bank.state.questions.length, 112)
    assert.ok(
      bank.state.questions.every(
        (q) => q.state === 'approved' && q.rights && !q.text && !q.answer && !q.source,
      ),
    )
    for (const action of ['status', 'node', 'save', 'import', 'removeNode', 'restore', 'classify'])
      await call(demo, teacher, { action, revision, data: {} }, 403)
    await call(demo, student, null, 403)
    await call(main, student, { action: 'generate' }, 403)
    const q = bank.state.questions.find((q) => q.type === 'mc')
    const data = {
      name: 'Đề thử',
      rows: [{ node: q.node, type: q.type, level: q.level, count: 1 }],
      minutes: 15,
      owner: 'giả mạo',
    }
    revision = (await call(demo, teacher, { revision, action: 'matrix', data })).revision
    const next = await call(demo, teacher, { revision, action: 'generate', data })
    exam = next.state.exams[0]
    revision = next.revision
    question = next.state.questions.find((q) => q.id === exam.ids[0])
    assert.ok(question.answer && question.text && !question.source)
    const outsider = (await call(demo, teacher2)).state
    assert.equal(outsider.exams.length + outsider.matrices.length, 0)
    for (const action of ['swap', 'remove'])
      await call(
        demo,
        teacher2,
        { revision, action, data: { collection: 'exams', id: exam.id, index: 0 } },
        403,
      )
  })
  await t.test('Đã tắt cả hai chiều giao bài, chỉ tự luyện và chấm sau khi nộp', async () => {
    const path = '/tasks?scope=demo&exam=' + exam.id
    for (const token of [teacher, teacher2, admin, student]) {
      await call(path, token, { action: 'assign', username: 'hocsinh' }, 403)
      await call(path, token, null, 403)
    }
    await call('/tasks', teacher, null, 403)
    await call('/practice?scope=demo', student, { action: 'one', data: { id: question.id } })
    const { tasks } = await call('/tasks', student)
    assert.equal(tasks.length, 1)
    assert.ok(!tasks[0].questions)
    taskId = tasks[0].id
    const detail = '/tasks?id=' + taskId
    const before = (await call(detail, student)).task
    assert.deepEqual(Object.keys(before.questions[0]).sort(), ['options', 'text', 'type'])
    assert.ok(!before.answers)
    await call(detail, other, null, 403)
    await call(detail, other, { action: 'submit', answers: ['A'] }, 403)
    await call(detail, student, { action: 'submit', answers: ['X'] }, 400)
    const body = { action: 'submit', answers: [question.answer], correct: 99 }
    const after = (await call(detail, student, body)).task
    assert.equal(after.correct, 1)
    assert.equal(after.questions[0].answer, question.answer)
    await call(detail, student, body, 400)
    await call(detail, other, null, 403)
    await call(path, teacher, null, 403)
    await call(path, teacher2, null, 403)
  })

  await t.test('Sửa ma trận giữ ID, đúng chủ sở hữu và không thay đề đã tạo', async () => {
    const before = await call(demo, teacher)
    const m = before.state.matrices[0]
    const data = {
      matrixId: m.id,
      name: 'Ôn tập lớp 6',
      minutes: 29,
      rows: [{ ...m.rows[0], count: 2 }],
    }
    const body = { action: 'editMatrix', revision, data }
    await call(demo, teacher2, body, 403)
    const after = await call(demo, teacher, body)
    revision = after.revision
    assert.equal(after.state.matrices.length, 1)
    assert.equal(after.state.matrices[0].id, m.id)
    assert.equal(after.state.matrices[0].rows[0].count, 2)
    assert.equal(after.state.exams[0].ids.length, 1)
  })
  const practice = '/practice?scope=demo'
  let retryId
  await t.test(
    'Học sinh tự tạo đề từ mẫu, không nhận kho hoặc đáp án và không thấy bài người khác',
    async () => {
      await call(practice, teacher, null, 403)
      const menu = await call(practice, other)
      assert.deepEqual(Object.keys(menu).sort(), ['counts', 'nodes'])
      assert.ok(
        menu.counts.every((q) => Object.keys(q).sort().join(',') === 'count,level,node,type'),
      )
      const { state } = await call(demo, admin)
      const q = state.questions.find((q) => q.type === 'mc' && q.state === 'approved')
      const essay = state.questions.find((q) => q.type === 'essay' && q.state === 'approved')
      const makeRow = ({ node, type, level, text }) => ({
        node,
        type,
        level,
        original: text,
        count: 1,
      })
      const body = {
        action: 'generate',
        data: { rows: [makeRow(q), makeRow(essay)], name: 'Ôn thi', minutes: 40 },
      }
      await call('/practice?scope=main', other, body, 400)
      const { result } = await call(practice, other, {
        action: 'suggest',
        data: { grade: 'g6', items: [q.text] },
      })
      assert.equal(result[0].node, q.node)
      assert.ok(!result[0].text && !result[0].answer)
      const { id } = await call(practice, other, body)
      const url = '/tasks?id=' + id
      const { task } = await call(url, other)
      assert.equal(task.kind, 'sample')
      assert.ok(
        task.questions.every(
          (x, i) => !x.answer && !x.solution && !x.node && x.text !== body.data.rows[i].original,
        ),
      )
      await call(url, student, null, 403)
      await call(url, other, { action: 'retry', position: 0 }, 400)
      await call(url, other, { action: 'mark', position: 1, wrong: true }, 400)
      const chosen = state.questions.find((x) => x.text === task.questions[0].text)
      const wrong = chosen.answer === 'A' ? 'B' : 'A'
      const submitted = await call(url, other, {
        action: 'submit',
        answers: [wrong, 'Bài tự luận'],
      })
      assert.equal(submitted.task.correct, 0)
      assert.equal(submitted.task.questions[0].mark, 'wrong')
      assert.equal(submitted.topics.length, 1)
      assert.equal(submitted.topics[0].node, q.node)
      assert.equal(submitted.topics[0].wrong, 1)
      assert.equal(submitted.task.questions[1].mark, 'pending')
      await call(url, other, { action: 'mark', position: 0, wrong: false }, 400)
      const marked = await call(url, other, { action: 'mark', position: 1, wrong: true })
      assert.equal(marked.topics.length, 2)
      assert.equal(
        (await call('/tasks', other)).topics.find((t) => t.node === essay.node).marked,
        1,
      )
      const cleared = await call(url, other, { action: 'mark', position: 1, wrong: false })
      assert.equal(cleared.topics.length, 1)
      const retry = await call(url, other, { action: 'retry', position: 0 })
      retryId = retry.id
      const more = (await call('/tasks?id=' + retryId, other)).task
      assert.equal(more.kind, 'retry')
      assert.equal(more.count, 3)
      assert.ok(
        more.questions.every(
          (x) =>
            !x.answer &&
            x.text !== chosen.text &&
            state.questions.some(
              (y) =>
                y.text === x.text &&
                y.node === chosen.node &&
                y.level === chosen.level &&
                y.type === chosen.type &&
                y.state === 'approved' &&
                y.rights,
            ),
        ),
      )
      assert.equal((await call(demo, admin)).revision, revision)
      await call('/tasks?id=' + retryId, student, null, 403)
    },
  )
  const shared = '/library?scope=demo'
  await t.test(
    'Chỉ lấy câu theo vai trò, thu hồi cả đề, bài và không lọt qua đổi câu',
    async () => {
      const all = (await call(shared, admin)).questions
      const group = all.filter(
        (q) => q.node === question.node && q.type === question.type && q.level === question.level,
      )
      const ids = group.map((q) => q.id)
      const set = async (ids, audience, status = 200) => {
        const r = await call(
          demo,
          admin,
          { revision, action: 'share', data: { ids, audience } },
          status,
        )
        if (r.revision) revision = r.revision
      }
      const draft = (await call(demo, admin)).state.questions.find((q) => q.state === 'draft')
      await set([draft.id], 'both', 400)
      await set(ids, 'anyone', 400)
      await call(demo, teacher, { revision, action: 'share', data: { ids, audience: 'both' } }, 403)
      await set(ids, 'student')
      const hidden = (await call(demo, teacher)).state
      assert.equal(hidden.exams[0].invalid, true)
      assert.ok(!hidden.questions.some((q) => q.node === question.node))
      const data = { name: 'Thử', minutes: 5, rows: [{ ...question, count: 1 }] }
      await call(demo, teacher, { revision, action: 'generate', data }, 400)
      await call(demo, teacher, { revision, action: 'swap', data: { id: exam.id, index: 0 } }, 403)
      assert.ok(!(await call(shared, teacher)).questions.some((q) => ids.includes(q.id)))
      const visible = (await call(shared, student)).questions
      assert.ok(visible.some((q) => q.id === question.id))
      assert.ok(visible.every((q) => !q.answer && !q.solution && !q.source && !q.audience))
      await set([question.id], 'both')
      await call(demo, teacher, { revision, action: 'swap', data: { id: exam.id, index: 0 } }, 400)
      await set(ids, 'teacher')
      assert.ok(!(await call(shared, student)).questions.some((q) => ids.includes(q.id)))
      assert.ok(!(await call(practice, student)).counts.some((q) => q.node === question.node))
      await call(practice, student, { action: 'one', data: question }, 403)
      await call(practice, student, { action: 'topic', data: { ...question, count: 1 } }, 403)
      await call(
        practice,
        student,
        {
          action: 'generate',
          data: { ...data, rows: [{ ...question, count: 1, original: 'mẫu' }] },
        },
        400,
      )
      await call('/tasks?id=' + taskId, student, null, 403)
      await set(ids, 'private')
      for (const user of [student, teacher])
        assert.ok(!(await call(shared, user)).questions.some((q) => ids.includes(q.id)))
      await set(ids, 'both')
    },
  )
  await t.test('Học sinh chọn chính xác dạng, mức độ và số lượng, không cần đề mẫu', async () => {
    const pool = (await call(practice, student)).counts.find((q) => q.node === question.node)
    const body = { action: 'topic', data: pool }
    const { id } = await call(practice, student, body)
    const { task } = await call('/tasks?id=' + id, student)
    assert.equal(task.kind, 'topic')
    assert.equal(task.count, pool.count)
    assert.ok(task.questions.every((q) => q.type === pool.type && !q.answer))
    assert.equal(new Set(task.questions.map((q) => q.text)).size, pool.count)
    for (const count of [0, 1.5, pool.count + 1, 101])
      await call(practice, student, { action: 'topic', data: { ...pool, count } }, 400)
    await call(practice, teacher, body, 403)
  })
  await t.test(
    'Quản lý tạo, thay tệp nhiều phần, ẩn, chuyển quyền và phát hiện cập nhật đồng thời',
    async () => {
      const doc = {
        action: 'save',
        title: 'Tổng ôn',
        grade: 'g9',
        note: 'Học kì I',
        audience: 'both',
      }
      const list = async (user) => (await call(shared, user)).documents
      await call(shared, '', null, 401)
      for (const user of [teacher, student]) await call(shared, user, doc, 403)
      await call(shared, admin, doc, 400)
      const { id } = await call(shared, admin, { ...doc, audience: 'private' })
      assert.equal((await list(student)).length, 0)
      assert.equal((await list(teacher)).length, 0)
      const url = shared + '&file=' + id
      const bytes = randomBytes(1024 ** 2 + 729)
      const begin = { action: 'begin', filename: 'Tài liệu.pdf', size: bytes.length }
      await call(shared, admin, { ...begin, size: 2 ** 31 + 1 }, 400)
      await call(shared, admin, { ...begin, filename: 'bad.html' }, 400)
      const { token } = await call(shared, admin, begin)
      const edit = { ...doc, id, version: 1, rights: true, token }
      await call(shared, admin, edit, 400)
      const chunk = {
        action: 'chunk',
        token,
        position: 0,
        content: bytes.subarray(0, 1024 ** 2).toString('base64'),
      }
      await call(shared, admin, chunk)
      await call(shared, admin, chunk, 400)
      await call(shared, admin, {
        ...chunk,
        position: 1024 ** 2,
        content: bytes.subarray(1024 ** 2).toString('base64'),
      })
      await call(shared, admin, edit)
      await call(shared, admin, { ...edit, token: null }, 400)
      await call(shared, admin, { action: 'cancel', token }, 404)
      const get = async (user) => {
        const r = await fetch('http://127.0.0.1:' + port + url, {
          headers: { 'X-MathBank-Session': user },
        })
        assert.equal(r.status, 200)
        return Buffer.from(await r.arrayBuffer())
      }
      for (const user of [student, teacher]) {
        assert.equal((await list(user))[0].title, doc.title)
        assert.deepEqual(await get(user), bytes)
      }
      await call('/library?scope=main&file=' + id, teacher, null, 404)
      const token2 = (await call(shared, admin, { ...begin, size: 3 })).token
      await call(shared, admin, { ...chunk, content: 'YWJj', token: token2 })
      await call(shared, admin, { ...edit, version: 2, token: token2, audience: 'teacher' })
      assert.equal((await get(teacher)).toString(), 'abc')
      await call(url, student, null, 404)
      await call(shared, admin, { ...edit, version: 3, token: null, audience: 'student' })
      await call(url, teacher, null, 404)
      assert.equal((await get(student)).toString(), 'abc')
      await call(shared, admin, { ...edit, version: 4, token: null, audience: 'private' })
      await call(url, student, null, 404)
    },
  )

  await t.test('Bản sao đầy đủ giữ tệp, bảng bài giao cũ chỉ còn lưu trữ', async () => {
    const db = new DatabaseSync(join(dir, 'mathbank.sqlite'))
    const s = (await call(demo, admin)).state
    const person = db.prepare('SELECT id FROM accounts WHERE username=?')
    const q = snapshot(s, exam.id)
    db.prepare(
      'INSERT INTO assignments(id,scope,exam,fingerprint,teacher,student,assigned) VALUES(?,?,?,?,?,?,?)',
    ).run(
      'legacy',
      'demo',
      exam.id,
      q.fingerprint,
      person.get('giaovien').id,
      person.get('hocsinh').id,
      new Date().toISOString(),
    )
    db.close()
    await call('/tasks?id=legacy', student, null, 403)
    assert.ok(!(await call('/tasks', student)).tasks.some((t) => t.id === 'legacy'))
    const saved = execFileSync(
      process.execPath,
      ['tools/sao-luu.mjs', join(dir, 'mathbank.sqlite'), dir],
      { encoding: 'utf8' },
    )
    assert.match(saved, /1 tài liệu .*1 tệp .*3 byte/)
    const path = saved.split('\n')[0].slice('Thư mục mới '.length)
    const copy = new DatabaseSync(join(path, 'mathbank.sqlite'), { readOnly: true })
    assert.equal(
      copy.prepare('SELECT count(*) AS n FROM assignments WHERE id=?').get('legacy').n,
      1,
    )
    assert.equal(Buffer.from(copy.prepare('SELECT data FROM pieces').get().data).toString(), 'abc')
    copy.close()
  })

  await t.test('Khởi động lại giữ bài nộp, khóa, cấp lại và đăng xuất thu hồi phiên', async () => {
    await stop()
    await start()
    assert.equal(readFileSync(file, 'utf8'), contents)
    await call('/auth', student, null, 401)
    admin = (await login('quanly', saved.quanly)).token
    const revisited = (await login('hs2', saved.hs2)).token
    const history = await call('/tasks', revisited)
    assert.ok(history.topics.some((t) => t.wrong))
    assert.ok(history.tasks.some((t) => t.kind === 'retry' || t.kind === 'sample'))
    const fresh = await login('hocsinh', saved.hocsinh)
    const id = fresh.user.id
    const path = '/tasks?id=' + taskId
    assert.equal((await call(path, fresh.token)).task.correct, 1)
    await call(accounts, admin, { action: 'lock', locked: true, id })
    await call(path, fresh.token, null, 401)
    await login('hocsinh', saved.hocsinh, 400)
    await call(accounts, admin, { action: 'lock', locked: false, id })
    const old = (await login('hocsinh', saved.hocsinh)).token
    const { temporaryPassword } = await call(accounts, admin, { action: 'reset', id })
    await call('/auth', old, null, 401)
    await login('hocsinh', saved.hocsinh, 400)
    student = await activate('hocsinh', temporaryPassword.password)
    await call(demo, admin, {
      revision,
      action: 'status',
      data: { id: question.id, state: 'blocked' },
    })
    await call(path, student, null, 403)
    await call('/auth', student, { action: 'logout' })
    await call('/tasks', student, null, 401)
  })
})
