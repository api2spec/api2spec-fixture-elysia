import { Elysia, t } from 'elysia'

// In-memory data stores
export const users = new Map<
  number,
  { id: number; name: string; email: string }
>()
export const posts = new Map<
  number,
  { id: number; userId: number; title: string; body: string }
>()

// Seed initial data
let userIdCounter = 0
let postIdCounter = 0

function seedData() {
  users.clear()
  posts.clear()
  userIdCounter = 0
  postIdCounter = 0

  // Seed users
  const alice = { id: ++userIdCounter, name: 'Alice', email: 'alice@example.com' }
  const bob = { id: ++userIdCounter, name: 'Bob', email: 'bob@example.com' }
  users.set(alice.id, alice)
  users.set(bob.id, bob)

  // Seed posts
  const post1 = { id: ++postIdCounter, userId: 1, title: 'First Post', body: 'Hello world' }
  const post2 = { id: ++postIdCounter, userId: 1, title: 'Second Post', body: 'Another post' }
  posts.set(post1.id, post1)
  posts.set(post2.id, post2)
}

seedData()

export function resetData() {
  seedData()
}

export function createApp() {
  const app = new Elysia()
    // Custom error handling
    .onError(({ code, error, set }) => {
      if (code === 'VALIDATION') {
        set.status = 400
        return {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body',
          errors: error.message,
        }
      }
      if (code === 'NOT_FOUND') {
        set.status = 404
        return {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        }
      }
    })
    // Health routes
    .get('/health', () => ({ status: 'ok', version: '0.1.0' }))
    .get('/health/ready', () => ({ status: 'ready', version: '0.1.0' }))

    // User routes
    .get('/users', () => Array.from(users.values()))

    .get(
      '/users/:id',
      ({ params, set }) => {
        const id = parseInt(params.id, 10)
        if (isNaN(id)) {
          set.status = 400
          return {
            code: 'VALIDATION_ERROR',
            message: 'Invalid user ID format',
          }
        }
        const user = users.get(id)
        if (!user) {
          set.status = 404
          return {
            code: 'NOT_FOUND',
            message: 'User not found',
          }
        }
        return user
      }
    )

    .post(
      '/users',
      ({ body, set }) => {
        const newUser = {
          id: ++userIdCounter,
          name: (body as { name: string; email: string }).name,
          email: (body as { name: string; email: string }).email,
        }
        users.set(newUser.id, newUser)
        set.status = 201
        return newUser
      },
      {
        body: t.Object({
          name: t.String({ minLength: 1 }),
          email: t.String({ format: 'email' }),
        }),
      }
    )

    .put(
      '/users/:id',
      ({ params, body, set }) => {
        const id = parseInt(params.id, 10)
        if (isNaN(id)) {
          set.status = 400
          return {
            code: 'VALIDATION_ERROR',
            message: 'Invalid user ID format',
          }
        }
        const existingUser = users.get(id)
        if (!existingUser) {
          set.status = 404
          return {
            code: 'NOT_FOUND',
            message: 'User not found',
          }
        }
        const updatedUser = {
          id,
          name: (body as { name: string; email: string }).name,
          email: (body as { name: string; email: string }).email,
        }
        users.set(id, updatedUser)
        return updatedUser
      },
      {
        body: t.Object({
          name: t.String({ minLength: 1 }),
          email: t.String({ format: 'email' }),
        }),
      }
    )

    .delete('/users/:id', ({ params, set }) => {
      const id = parseInt(params.id, 10)
      if (isNaN(id)) {
        set.status = 400
        return {
          code: 'VALIDATION_ERROR',
          message: 'Invalid user ID format',
        }
      }
      const existingUser = users.get(id)
      if (!existingUser) {
        set.status = 404
        return {
          code: 'NOT_FOUND',
          message: 'User not found',
        }
      }
      users.delete(id)
      set.status = 204
      return null
    })

    .get('/users/:id/posts', ({ params, set }) => {
      const userId = parseInt(params.id, 10)
      if (isNaN(userId)) {
        set.status = 400
        return {
          code: 'VALIDATION_ERROR',
          message: 'Invalid user ID format',
        }
      }
      const user = users.get(userId)
      if (!user) {
        set.status = 404
        return {
          code: 'NOT_FOUND',
          message: 'User not found',
        }
      }
      return Array.from(posts.values()).filter((post) => post.userId === userId)
    })

    // Post routes
    .get('/posts', () => Array.from(posts.values()))

    .get('/posts/:id', ({ params, set }) => {
      const id = parseInt(params.id, 10)
      if (isNaN(id)) {
        set.status = 400
        return {
          code: 'VALIDATION_ERROR',
          message: 'Invalid post ID format',
        }
      }
      const post = posts.get(id)
      if (!post) {
        set.status = 404
        return {
          code: 'NOT_FOUND',
          message: 'Post not found',
        }
      }
      return post
    })

    .post(
      '/posts',
      ({ body, set }) => {
        const postBody = body as { userId: number; title: string; body: string }
        const user = users.get(postBody.userId)
        if (!user) {
          set.status = 400
          return {
            code: 'VALIDATION_ERROR',
            message: 'User not found',
          }
        }
        const newPost = {
          id: ++postIdCounter,
          userId: postBody.userId,
          title: postBody.title,
          body: postBody.body,
        }
        posts.set(newPost.id, newPost)
        set.status = 201
        return newPost
      },
      {
        body: t.Object({
          userId: t.Number({ minimum: 1 }),
          title: t.String({ minLength: 1 }),
          body: t.String({ minLength: 1 }),
        }),
      }
    )

    .put(
      '/posts/:id',
      ({ params, body, set }) => {
        const id = parseInt(params.id, 10)
        if (isNaN(id)) {
          set.status = 400
          return {
            code: 'VALIDATION_ERROR',
            message: 'Invalid post ID format',
          }
        }
        const existingPost = posts.get(id)
        if (!existingPost) {
          set.status = 404
          return {
            code: 'NOT_FOUND',
            message: 'Post not found',
          }
        }
        const updatedPost = {
          id,
          userId: existingPost.userId,
          title: (body as { title: string; body: string }).title,
          body: (body as { title: string; body: string }).body,
        }
        posts.set(id, updatedPost)
        return updatedPost
      },
      {
        body: t.Object({
          title: t.String({ minLength: 1 }),
          body: t.String({ minLength: 1 }),
        }),
      }
    )

    .delete('/posts/:id', ({ params, set }) => {
      const id = parseInt(params.id, 10)
      if (isNaN(id)) {
        set.status = 400
        return {
          code: 'VALIDATION_ERROR',
          message: 'Invalid post ID format',
        }
      }
      const existingPost = posts.get(id)
      if (!existingPost) {
        set.status = 404
        return {
          code: 'NOT_FOUND',
          message: 'Post not found',
        }
      }
      posts.delete(id)
      set.status = 204
      return null
    })

  return app
}
