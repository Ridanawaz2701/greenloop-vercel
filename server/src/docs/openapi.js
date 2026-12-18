// OpenAPI 3 description of the GreenLoop API. Served as JSON at /api/openapi.json and as Swagger UI at /api/docs.
const err = (description) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });
const ok = (description, schema) => ({ description, content: { 'application/json': { schema } } });
const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[0-9a-f]{24}$' } };
const body = (ref) => ({ required: true, content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } } });
const auth = [{ cookieAuth: [] }];
const R401 = err('Not logged in'), R403 = err('Logged in but not allowed (wrong role or not the owner)'), R404 = err('Not found'), R422 = err('Validation failed (errors listed per field)'), R400 = err('Malformed id, JSON or filter');

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'GreenLoop API',
    version: '3.0.0',
    description: 'Recycling Pickup Coordinator (CS344 Assignment 3). Log in with POST /api/auth/login: the response sets an httpOnly cookie that Swagger UI and the browser send automatically.',
  },
  tags: [{ name: 'Auth' }, { name: 'Slots' }, { name: 'Requests' }, { name: 'Stats' }],
  components: {
    securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'gl_token' } },
    schemas: {
      Error: { type: 'object', properties: { ok: { type: 'boolean', example: false }, code: { type: 'string', example: 'validation' }, message: { type: 'string' }, errors: { type: 'object', additionalProperties: { type: 'string' } } } },
      User: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: ['resident', 'coordinator'] } } },
      Register: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', example: 'Maryam Tariq' }, email: { type: 'string', example: 'maryam@greenloop.test' }, password: { type: 'string', example: 'Recycle2026' } } },
      Login: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', example: 'coordinator@greenloop.test' }, password: { type: 'string' } } },
      Slot: { type: 'object', properties: { id: { type: 'string' }, zone: { type: 'string' }, day: { type: 'string' }, timeRange: { type: 'string', example: '09:00–11:00' }, capacity: { type: 'integer' }, booked: { type: 'integer' }, spaceLeft: { type: 'integer' }, maxKg: { type: 'integer' }, materials: { type: 'array', items: { type: 'string' } } } },
      SlotInput: { type: 'object', required: ['zone', 'day', 'timeRange', 'capacity', 'maxKg', 'materials'], properties: { zone: { type: 'string' }, day: { type: 'string', enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }, timeRange: { type: 'string', example: '09:00–11:00' }, capacity: { type: 'integer', minimum: 1, maximum: 100 }, maxKg: { type: 'integer', minimum: 1, maximum: 200 }, materials: { type: 'array', items: { type: 'string', example: 'paper' } } } },
      Request: { type: 'object', properties: { id: { type: 'string' }, status: { type: 'string', enum: ['pending', 'confirmed', 'collected', 'rejected'] }, name: { type: 'string' }, phone: { type: 'string', example: '03001234567' }, address: { type: 'string' }, weight: { type: 'number' }, credit: { type: 'integer' }, notes: { type: 'string' }, materials: { type: 'array', items: { type: 'string' } }, slotId: { type: 'string' }, zone: { type: 'string' }, day: { type: 'string' }, timeRange: { type: 'string' }, statusHistory: { type: 'array', items: { type: 'object' } }, user: { type: 'object', description: 'Only in coordinator responses' } } },
      RequestInput: { type: 'object', required: ['name', 'phone', 'address', 'slotId', 'materials', 'weight'], properties: { name: { type: 'string', minLength: 3, maxLength: 60 }, phone: { type: 'string', example: '0300-1234567' }, address: { type: 'string', minLength: 8, maxLength: 120 }, slotId: { type: 'string' }, materials: { type: 'array', items: { type: 'string' } }, weight: { type: 'number', minimum: 1, maximum: 200 }, notes: { type: 'string', maxLength: 200 } } },
      StatusChange: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['confirmed', 'collected', 'rejected'] }, note: { type: 'string', maxLength: 200 } } },
    },
  },
  paths: {
    '/api/auth/register': { post: { tags: ['Auth'], summary: 'Create a resident account (a role in the body is ignored)', requestBody: body('Register'), responses: { 201: ok('Account created, cookie set', { type: 'object', properties: { ok: { type: 'boolean' }, user: { $ref: '#/components/schemas/User' } } }), 409: err('Email already used'), 422: R422 } } },
    '/api/auth/login': { post: { tags: ['Auth'], summary: 'Log in (sets the httpOnly cookie)', requestBody: body('Login'), responses: { 200: ok('Logged in', { type: 'object', properties: { ok: { type: 'boolean' }, user: { $ref: '#/components/schemas/User' } } }), 401: err('Invalid email or password'), 422: R422, 429: err('Too many attempts') } } },
    '/api/auth/logout': { post: { tags: ['Auth'], summary: 'Log out (clears the cookie)', responses: { 204: { description: 'Logged out' } } } },
    '/api/auth/me': { get: { tags: ['Auth'], summary: 'Current user', security: auth, responses: { 200: ok('The user', { type: 'object', properties: { user: { $ref: '#/components/schemas/User' } } }), 401: R401 } } },
    '/api/meta': { get: { tags: ['Slots'], summary: 'Materials (with rates), zones, days and statuses', responses: { 200: { description: 'Reference data' } } } },
    '/api/slots': {
      get: { tags: ['Slots'], summary: 'List / search / filter slots (public)', parameters: ['zone', 'day', 'material', 'q', 'available'].map((n) => ({ name: n, in: 'query', schema: { type: 'string' }, description: n === 'available' ? '1 = only slots with space' : undefined })), responses: { 200: ok('Slots and total count', { type: 'object', properties: { slots: { type: 'array', items: { $ref: '#/components/schemas/Slot' } }, total: { type: 'integer' } } }), 400: R400 } },
      post: { tags: ['Slots'], summary: 'Create a slot (coordinator)', security: auth, requestBody: body('SlotInput'), responses: { 201: ok('Created', { $ref: '#/components/schemas/Slot' }), 401: R401, 403: R403, 409: err('Same zone/day/time exists'), 422: R422 } },
    },
    '/api/slots/{id}': {
      get: { tags: ['Slots'], summary: 'One slot', parameters: [id], responses: { 200: ok('Slot', { $ref: '#/components/schemas/Slot' }), 400: R400, 404: R404 } },
      put: { tags: ['Slots'], summary: 'Update a slot (coordinator)', security: auth, parameters: [id], requestBody: body('SlotInput'), responses: { 200: ok('Updated', { $ref: '#/components/schemas/Slot' }), 401: R401, 403: R403, 404: R404, 409: err('Slot has active requests'), 422: R422 } },
      delete: { tags: ['Slots'], summary: 'Delete a slot with no request history (coordinator)', security: auth, parameters: [id], responses: { 204: { description: 'Deleted' }, 401: R401, 403: R403, 404: R404, 409: err('Slot has requests') } },
    },
    '/api/requests': {
      get: { tags: ['Requests'], summary: 'Residents: my requests. Coordinators: all requests', security: auth, parameters: ['status', 'zone', 'q', 'page', 'limit'].map((n) => ({ name: n, in: 'query', schema: { type: 'string' } })), responses: { 200: ok('Page of requests', { type: 'object', properties: { requests: { type: 'array', items: { $ref: '#/components/schemas/Request' } }, total: { type: 'integer' }, page: { type: 'integer' }, pages: { type: 'integer' } } }), 400: R400, 401: R401 } },
      post: { tags: ['Requests'], summary: 'Book a pickup (resident only)', security: auth, requestBody: body('RequestInput'), responses: { 201: ok('Created (status pending)', { $ref: '#/components/schemas/Request' }), 401: R401, 403: R403, 422: R422 } },
    },
    '/api/requests/{id}': {
      get: { tags: ['Requests'], summary: 'One request (owner or coordinator)', security: auth, parameters: [id], responses: { 200: ok('Request', { $ref: '#/components/schemas/Request' }), 400: R400, 401: R401, 403: R403, 404: R404 } },
      put: { tags: ['Requests'], summary: 'Edit my pending request (owner only)', security: auth, parameters: [id], requestBody: body('RequestInput'), responses: { 200: ok('Updated', { $ref: '#/components/schemas/Request' }), 401: R401, 403: R403, 404: R404, 409: err('Request is no longer pending'), 422: R422 } },
      delete: { tags: ['Requests'], summary: 'Cancel a request (owner, or any for a coordinator). Completed pickups cannot be removed by residents', security: auth, parameters: [id], responses: { 204: { description: 'Deleted, place returned to the slot' }, 401: R401, 403: R403, 404: R404, 409: err('Completed pickup') } },
    },
    '/api/requests/{id}/status': { patch: { tags: ['Requests'], summary: 'Move a request through the workflow (coordinator only)', description: 'pending → confirmed | rejected; confirmed → collected | rejected. collected and rejected free the slot place.', security: auth, parameters: [id], requestBody: body('StatusChange'), responses: { 200: ok('Updated', { $ref: '#/components/schemas/Request' }), 401: R401, 403: R403, 404: R404, 409: err('Transition not allowed'), 422: R422 } } },
    '/api/stats/public': { get: { tags: ['Stats'], summary: 'Public totals and places left per zone', responses: { 200: { description: 'Stats' } } } },
    '/api/stats/me': { get: { tags: ['Stats'], summary: 'My recycling impact (any logged-in user)', security: auth, responses: { 200: { description: 'Stats' }, 401: R401 } } },
    '/api/stats/summary': { get: { tags: ['Stats'], summary: 'System summary built with MongoDB aggregation (coordinator only)', security: auth, responses: { 200: { description: 'Stats' }, 401: R401, 403: R403 } } },
  },
};
