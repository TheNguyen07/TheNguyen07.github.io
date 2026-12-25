import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const p = await PGlite.create()
const sql = readFileSync(new URL('../supabase/atlas.sql', import.meta.url), 'utf8')
const a = '00000000-0000-4000-8000-000000000001',
  b = '00000000-0000-4000-8000-000000000002'
await p.exec(`create role authenticated;create role anon;
create schema auth; create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$ select current_setting('request.jwt.claim.sub', true)::uuid $$;
grant usage on schema auth to authenticated,anon;
`)
await p.exec(sql)
await p.exec(`set role authenticated;set request.jwt.claim.sub='${a}';`)
const insert = (id) =>
  p.query('insert into atlas_progress(user_id,record) values($1,$2)', [id, { reset: 0, events: {} }])
await insert(a)
await assert.rejects(insert(b), /row-level security/)
let r = await p.query('select * from atlas_progress')
assert.equal(r.rows.length, 1)
await assert.rejects(p.query('update atlas_progress set user_id=$1', [b]), /row-level security/)
await p.exec(`set request.jwt.claim.sub='${b}'`)
assert.equal((await p.query('select * from atlas_progress')).rows.length, 0)
assert.equal((await p.query('update atlas_progress set revision=2')).affectedRows, 0)
await insert(b)
await p.exec('set role anon')
await assert.rejects(p.query('select * from atlas_progress'), /permission denied/)
console.log(
  'PASS own insert/select + deny cross-owner insert select update owner reassignment + deny anon',
)
// Exercise the same optimistic read/update operations used by Supabase JS,
// using SQL directly in PGlite. No remote accounts or service keys are needed.
import { blank, merge, reconcile } from '../src/explorer/learning.js'
await p.exec(`set role authenticated;set request.jwt.claim.sub='${a}'`)
let competing = false
const db = {
  from(table) {
    assert.equal(table, 'atlas_progress')
    let kind = 'read',
      payload,
      where = {}
    const query = {
      eq(field, x) {
        where[field] = x
        return query
      },
      update(body) {
        kind = 'update'
        payload = body
        return query
      },
      select() {
        if (kind === 'read') return query
        return (async () => {
          if (competing) {
            competing = false
            await p.query(
              'update atlas_progress set revision=revision+1,record=$1 where user_id=$2',
              [{ reset: 0, events: { other: { kind: 'bookmark' } } }, a],
            )
          }
          const { rows } = await p.query(
            'update atlas_progress set revision=$1,record=$2 where user_id=$3 and revision=$4 returning revision',
            [payload.revision, payload.record, where.user_id, where.revision],
          )
          return { data: rows }
        })()
      },
      async maybeSingle() {
        const { rows } = await p.query(
          'select revision,record from atlas_progress where user_id=$1',
          [where.user_id],
        )
        return { data: rows[0] }
      },
    }
    return query
  },
}
const first = { reset: 0, events: { first: { kind: 'visit' } } }
competing = true
const client1 = await reconcile(db, a, first)
assert.deepEqual(Object.keys(client1.events).sort(), ['first', 'other'])
const client2 = await reconcile(db, a, { reset: 0, events: { second: { kind: 'answer' } } })
assert.equal(Object.keys(client2.events).length, 3)
assert.deepEqual(await reconcile(db, a, client1), client2)
const reset = await reconcile(db, a, blank(50))
assert.deepEqual(reset, blank(50))
assert.deepEqual(await reconcile(db, a, client2), reset)
console.log('PASS revision conflict recovery, distinct devices, stale writes and reset')
await p.close()
