#!/usr/bin/env bash
# Phase 1: one-time host prep for the Fortinet lab (Fedora). Run with sudo.
set -euo pipefail

user="${SUDO_USER:?run this with sudo}"

dnf install -y virt-install qemu-img socat libvirt-daemon-config-network libvirt-daemon-driver-network libvirt-daemon-driver-storage

# Fedora uses modular libvirt daemons; virtqemud is already enabled.
systemctl enable --now virtqemud.socket virtnetworkd.socket virtstoraged.socket virtlogd.socket

usermod -aG libvirt "$user"

echo "Done. Log out and back in (or run 'newgrp libvirt') so '$user' can use qemu:///system without sudo."
