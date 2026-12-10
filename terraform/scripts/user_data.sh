#!/bin/bash
set -euxo pipefail

# Base packages: Node.js 20 LTS and Git
dnf update -y
dnf install -y nodejs20 git

# Process manager with systemd startup for the ec2-user
npm install -g pm2
env PATH=$PATH:/usr/bin pm2 startup systemd -u ec2-user --hp /home/ec2-user

# Application directory owned by the deploy user
mkdir -p /opt/college-events
chown ec2-user:ec2-user /opt/college-events
