#!/bin/sh
set -eu

# Docker-published ports bypass ordinary UFW input rules. These services are
# already reached through Nginx on localhost, so reject only direct WAN access.
for original_port in 3001 3002 9090; do
    if ! iptables -w 5 -C DOCKER-USER -i eth0 -p tcp \
        -m conntrack --ctorigdstport "$original_port" -j DROP 2>/dev/null; then
        iptables -w 5 -I DOCKER-USER 1 -i eth0 -p tcp \
            -m conntrack --ctorigdstport "$original_port" -j DROP
    fi
done
