'use strict';
const util = require('./handler-util');
const postsHandler = require('./posts-handler');

function route(req, res) {
  if (
    process.env.NODE_ENV === 'production' &&
    req.headers['x-forwarded-proto'] === 'http'
  ) {
    util.handleNotFound(req, res);
    return;
  }

  // ?以降のクエリパラメータを取り除いた、純粋なパス部分だけ取り出す処理
  const pathname = req.url.split('?')[0];

  // 削除API: /api/admin/messages/:id
  if (pathname.startsWith('/api/admin/messages/')) {
    postsHandler.handleDelete(req, res, pathname);
    return;
  }

  switch (pathname) {
    case '/':
      util.handleTopPage(req, res);
      break;
    case '/admin':
      util.handleStaticFile(req, res, '/admin.html');
      break;
    case '/api/messages':
      postsHandler.handle(req, res);
      break;
    default:
      util.handleStaticFile(req, res, pathname);
      break;
  }
}

module.exports = {
  route
};
