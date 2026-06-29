'use strict';

var fs = require('fs');
var path = require('path');

var Promise;

exports.setup = function (options) {
  Promise = options.Promise;
};

exports.up = function (db) {
  var sql = fs.readFileSync(path.join(__dirname, '002-create-dedup-moderation-log.sql'), 'utf-8');
  return db.runSql(sql);
};

exports.down = function (db) {
  return db.runSql('DROP TABLE IF EXISTS dedup_moderation_log;');
};

exports._meta = {
  version: 1,
};
