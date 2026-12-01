import {createServer} from 'node:http';

const pages = {
  '/': ['Super Insecure Tech Store Internal Portal', '<p>Internal operations information.</p><a href="/staff">Staff directory</a>'],
  '/internal/marker': ['Super Insecure Tech Store Diagnostics', '<p>FAKE-TRAINING-DATA</p>']
};

// Entirely fictional staff records for the intentionally vulnerable SSRF lab.
const staffDirectory = {
  organization: 'Super Insecure Tech Store',
  department: 'Internal Operations',
  employees: [
    {id: 1001, name: 'Emily Carter', department: 'Operations', email: 'emily.carter@tech-store.com'},
    {id: 1002, name: 'James Mitchell', department: 'Inventory', email: 'james.mitchell@tech-store.com'},
    {id: 1003, name: 'Olivia Bennett', department: 'Customer Support', email: 'olivia.bennett@tech-store.com'},
    {id: 1004, name: 'Ethan Brooks', department: 'IT Support', email: 'ethan.brooks@tech-store.com'}
  ]
};

createServer((request, response) => {
  const route = new URL(request.url ?? '/', 'http://localhost').pathname;
  if (request.method === 'GET' && route === '/staff') {
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    response.end(JSON.stringify(staffDirectory));
    return;
  }

  const entry = pages[route];
  const status = request.method !== 'GET' ? 405 : entry ? 200 : 404;
  const [title, body] = status === 405 ? ['Method Not Allowed', 'GET only'] : entry ?? ['Not Found', 'Page not found'];
  response.writeHead(status, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  response.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+title+'</title></head><body><main><h1>'+title+'</h1>'+body+'</main></body></html>');
}).listen(80, '127.0.0.1');
