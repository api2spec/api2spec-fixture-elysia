import { Elysia, t } from 'elysia'

const app = new Elysia()

// Health routes
app.get('/health', () => ({ status: 'ok', version: '0.1.0' }))
app.get('/health/ready', () => ({ status: 'ready', version: '0.1.0' }))

// User routes
app.get('/users', () => [
  { id: 1, name: 'Alice', email: 'alice@example.com' },
  { id: 2, name: 'Bob', email: 'bob@example.com' },
])

app.get('/users/:id', ({ params }) => ({
  id: parseInt(params.id),
  name: 'Sample User',
  email: 'user@example.com',
}))

app.post('/users', ({ body, set }) => {
  set.status = 201
  return { ...(body as any), id: 1 }
})

app.put('/users/:id', ({ params, body }) => ({
  ...(body as any),
  id: parseInt(params.id),
}))

app.delete('/users/:id', ({ set }) => {
  set.status = 204
  return null
})

app.get('/users/:userId/posts', ({ params }) => [
  { id: 1, userId: parseInt(params.userId), title: 'User Post', body: 'Content' },
])

// Post routes
app.get('/posts', () => [
  { id: 1, userId: 1, title: 'First Post', body: 'Hello world' },
  { id: 2, userId: 1, title: 'Second Post', body: 'Another post' },
])

app.get('/posts/:id', ({ params }) => ({
  id: parseInt(params.id),
  userId: 1,
  title: 'Sample Post',
  body: 'Post body',
}))

app.post('/posts', ({ body, set }) => {
  set.status = 201
  return { ...(body as any), id: 1 }
})

app.listen(8080)

console.log('Server running on http://localhost:8080')
