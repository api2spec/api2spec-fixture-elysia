import { describe, it, expect, beforeEach } from 'bun:test'
import { createApp, resetData, users, posts } from './app'

const app = createApp()

// Helper function to make requests
async function request(
  method: string,
  path: string,
  body?: Record<string, unknown>
) {
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  }
  if (body) {
    options.body = JSON.stringify(body)
  }
  return app.handle(new Request(`http://localhost${path}`, options))
}

describe('Health API', () => {
  describe('GET /health', () => {
    it('should return health status with ok', async () => {
      const response = await request('GET', '/health')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body.status).toBe('ok')
      expect(body.version).toBe('0.1.0')
    })
  })

  describe('GET /health/ready', () => {
    it('should return readiness status', async () => {
      const response = await request('GET', '/health/ready')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body.status).toBe('ready')
      expect(body.version).toBe('0.1.0')
    })
  })
})

describe('Users API', () => {
  beforeEach(() => {
    resetData()
  })

  describe('GET /users', () => {
    it('should return list of users', async () => {
      const response = await request('GET', '/users')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body.length).toBe(2)
      expect(body[0]).toHaveProperty('id')
      expect(body[0]).toHaveProperty('name')
      expect(body[0]).toHaveProperty('email')
    })

    it('should return seeded users Alice and Bob', async () => {
      const response = await request('GET', '/users')

      expect(response.status).toBe(200)
      const body = await response.json()
      const names = body.map((u: { name: string }) => u.name)
      expect(names).toContain('Alice')
      expect(names).toContain('Bob')
    })
  })

  describe('GET /users/:id', () => {
    it('should return a user by id', async () => {
      const response = await request('GET', '/users/1')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body.id).toBe(1)
      expect(body.name).toBe('Alice')
      expect(body.email).toBe('alice@example.com')
    })

    it('should return 404 for non-existent user', async () => {
      const response = await request('GET', '/users/999')

      expect(response.status).toBe(404)
      const body = await response.json()
      expect(body.code).toBe('NOT_FOUND')
      expect(body.message).toBe('User not found')
    })

    it('should return 400 for invalid user ID format', async () => {
      const response = await request('GET', '/users/invalid')

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
      expect(body.message).toBe('Invalid user ID format')
    })
  })

  describe('POST /users', () => {
    it('should create a new user', async () => {
      const response = await request('POST', '/users', {
        name: 'Charlie',
        email: 'charlie@example.com',
      })

      expect(response.status).toBe(201)
      const body = await response.json()
      expect(body.id).toBeDefined()
      expect(body.name).toBe('Charlie')
      expect(body.email).toBe('charlie@example.com')
    })

    it('should return 400 for missing name', async () => {
      const response = await request('POST', '/users', {
        email: 'test@example.com',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for missing email', async () => {
      const response = await request('POST', '/users', {
        name: 'Test User',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for invalid email format', async () => {
      const response = await request('POST', '/users', {
        name: 'Test User',
        email: 'not-an-email',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for empty name', async () => {
      const response = await request('POST', '/users', {
        name: '',
        email: 'test@example.com',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('PUT /users/:id', () => {
    it('should update an existing user', async () => {
      const response = await request('PUT', '/users/1', {
        name: 'Alice Updated',
        email: 'alice.updated@example.com',
      })

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body.id).toBe(1)
      expect(body.name).toBe('Alice Updated')
      expect(body.email).toBe('alice.updated@example.com')
    })

    it('should return 404 for non-existent user', async () => {
      const response = await request('PUT', '/users/999', {
        name: 'Updated Name',
        email: 'updated@example.com',
      })

      expect(response.status).toBe(404)
      const body = await response.json()
      expect(body.code).toBe('NOT_FOUND')
      expect(body.message).toBe('User not found')
    })

    it('should return 400 for invalid user ID format', async () => {
      const response = await request('PUT', '/users/invalid', {
        name: 'Updated Name',
        email: 'updated@example.com',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for missing required fields', async () => {
      const response = await request('PUT', '/users/1', {
        name: 'Updated Name',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for invalid email format in update', async () => {
      const response = await request('PUT', '/users/1', {
        name: 'Updated Name',
        email: 'invalid-email',
      })

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('DELETE /users/:id', () => {
    it('should delete an existing user', async () => {
      const deleteResponse = await request('DELETE', '/users/1')
      expect(deleteResponse.status).toBe(204)

      // Verify user is deleted
      const getResponse = await request('GET', '/users/1')
      expect(getResponse.status).toBe(404)
    })

    it('should return 404 for non-existent user', async () => {
      const response = await request('DELETE', '/users/999')

      expect(response.status).toBe(404)
      const body = await response.json()
      expect(body.code).toBe('NOT_FOUND')
      expect(body.message).toBe('User not found')
    })

    it('should return 400 for invalid user ID format', async () => {
      const response = await request('DELETE', '/users/invalid')

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('GET /users/:id/posts', () => {
    it('should return posts for a user', async () => {
      const response = await request('GET', '/users/1/posts')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body.length).toBe(2)
      expect(body.every((p: { userId: number }) => p.userId === 1)).toBe(true)
    })

    it('should return empty array for user with no posts', async () => {
      const response = await request('GET', '/users/2/posts')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body.length).toBe(0)
    })

    it('should return 404 for non-existent user', async () => {
      const response = await request('GET', '/users/999/posts')

      expect(response.status).toBe(404)
      const body = await response.json()
      expect(body.code).toBe('NOT_FOUND')
      expect(body.message).toBe('User not found')
    })

    it('should return 400 for invalid user ID format', async () => {
      const response = await request('GET', '/users/invalid/posts')

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
    })
  })
})

describe('Posts API', () => {
  beforeEach(() => {
    resetData()
  })

  describe('GET /posts', () => {
    it('should return list of posts', async () => {
      const response = await request('GET', '/posts')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body.length).toBe(2)
    })

    it('should return posts with expected properties', async () => {
      const response = await request('GET', '/posts')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body[0]).toHaveProperty('id')
      expect(body[0]).toHaveProperty('userId')
      expect(body[0]).toHaveProperty('title')
      expect(body[0]).toHaveProperty('body')
    })

    it('should return seeded posts', async () => {
      const response = await request('GET', '/posts')

      expect(response.status).toBe(200)
      const body = await response.json()
      const titles = body.map((p: { title: string }) => p.title)
      expect(titles).toContain('First Post')
      expect(titles).toContain('Second Post')
    })
  })

  describe('GET /posts/:id', () => {
    it('should return a post by id', async () => {
      const response = await request('GET', '/posts/1')

      expect(response.status).toBe(200)
      const body = await response.json()
      expect(body.id).toBe(1)
      expect(body.title).toBe('First Post')
      expect(body.body).toBe('Hello world')
      expect(body.userId).toBe(1)
    })

    it('should return 404 for non-existent post', async () => {
      const response = await request('GET', '/posts/999')

      expect(response.status).toBe(404)
      const body = await response.json()
      expect(body.code).toBe('NOT_FOUND')
      expect(body.message).toBe('Post not found')
    })

    it('should return 400 for invalid post ID format', async () => {
      const response = await request('GET', '/posts/invalid')

      expect(response.status).toBe(400)
      const body = await response.json()
      expect(body.code).toBe('VALIDATION_ERROR')
      expect(body.message).toBe('Invalid post ID format')
    })
  })

  describe('POST /posts', () => {
    it('should create a new post', async () => {
      const response = await request('POST', '/posts', {
        userId: 1,
        title: 'New Post',
        body: 'New post content',
      })

      expect(response.status).toBe(201)
      const responseBody = await response.json()
      expect(responseBody.id).toBeDefined()
      expect(responseBody.userId).toBe(1)
      expect(responseBody.title).toBe('New Post')
      expect(responseBody.body).toBe('New post content')
    })

    it('should return 400 for missing userId', async () => {
      const response = await request('POST', '/posts', {
        title: 'New Post',
        body: 'New post content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for missing title', async () => {
      const response = await request('POST', '/posts', {
        userId: 1,
        body: 'New post content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for missing body', async () => {
      const response = await request('POST', '/posts', {
        userId: 1,
        title: 'New Post',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for empty title', async () => {
      const response = await request('POST', '/posts', {
        userId: 1,
        title: '',
        body: 'New post content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for empty body', async () => {
      const response = await request('POST', '/posts', {
        userId: 1,
        title: 'New Post',
        body: '',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for non-existent userId', async () => {
      const response = await request('POST', '/posts', {
        userId: 999,
        title: 'New Post',
        body: 'New post content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
      expect(responseBody.message).toBe('User not found')
    })

    it('should return 400 for invalid userId type', async () => {
      const response = await request('POST', '/posts', {
        userId: 'not-a-number',
        title: 'New Post',
        body: 'New post content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('PUT /posts/:id', () => {
    it('should update an existing post', async () => {
      const response = await request('PUT', '/posts/1', {
        title: 'Updated Title',
        body: 'Updated body content',
      })

      expect(response.status).toBe(200)
      const responseBody = await response.json()
      expect(responseBody.id).toBe(1)
      expect(responseBody.title).toBe('Updated Title')
      expect(responseBody.body).toBe('Updated body content')
      expect(responseBody.userId).toBe(1) // userId should remain unchanged
    })

    it('should return 404 for non-existent post', async () => {
      const response = await request('PUT', '/posts/999', {
        title: 'Updated Title',
        body: 'Updated body content',
      })

      expect(response.status).toBe(404)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('NOT_FOUND')
      expect(responseBody.message).toBe('Post not found')
    })

    it('should return 400 for invalid post ID format', async () => {
      const response = await request('PUT', '/posts/invalid', {
        title: 'Updated Title',
        body: 'Updated body content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
      expect(responseBody.message).toBe('Invalid post ID format')
    })

    it('should return 400 for missing title', async () => {
      const response = await request('PUT', '/posts/1', {
        body: 'Updated body content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for missing body', async () => {
      const response = await request('PUT', '/posts/1', {
        title: 'Updated Title',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for empty title', async () => {
      const response = await request('PUT', '/posts/1', {
        title: '',
        body: 'Updated body content',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })

    it('should return 400 for empty body', async () => {
      const response = await request('PUT', '/posts/1', {
        title: 'Updated Title',
        body: '',
      })

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('DELETE /posts/:id', () => {
    it('should delete an existing post', async () => {
      const deleteResponse = await request('DELETE', '/posts/1')
      expect(deleteResponse.status).toBe(204)

      // Verify post is deleted
      const getResponse = await request('GET', '/posts/1')
      expect(getResponse.status).toBe(404)
    })

    it('should return 404 for non-existent post', async () => {
      const response = await request('DELETE', '/posts/999')

      expect(response.status).toBe(404)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('NOT_FOUND')
      expect(responseBody.message).toBe('Post not found')
    })

    it('should return 400 for invalid post ID format', async () => {
      const response = await request('DELETE', '/posts/invalid')

      expect(response.status).toBe(400)
      const responseBody = await response.json()
      expect(responseBody.code).toBe('VALIDATION_ERROR')
      expect(responseBody.message).toBe('Invalid post ID format')
    })
  })
})
