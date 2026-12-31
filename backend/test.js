fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Test', email: 'test1@example.com', password: 'weak', role: 'user' })
}).then(r => r.json().then(j => console.log('Weak test:', r.status, j)));

fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Test', email: 'test2@example.com', password: 'Str0ngP@ss!', role: 'user' })
}).then(r => r.json().then(j => console.log('Strong test:', r.status, j)));
