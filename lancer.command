#!/bin/bash
cd "$(dirname "$0")"
(sleep 1; open -a Safari http://localhost:8805/) &
node server.js
