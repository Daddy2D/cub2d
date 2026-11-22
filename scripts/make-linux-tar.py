#!/usr/bin/env python3
"""Create a Linux-friendly tar.gz with stable owner and executable modes."""
import os
import sys
import tarfile

source, destination = sys.argv[1], sys.argv[2]
root_name = os.path.basename(os.path.normpath(source))
executables = {"start.sh", "install.sh", "check.sh", "serve.py"}


def normalize(member):
    member.uid = 0
    member.gid = 0
    member.uname = "root"
    member.gname = "root"
    base = os.path.basename(member.name)
    if member.isdir() or base in executables:
        member.mode = 0o755
    else:
        member.mode = 0o644
    return member


with tarfile.open(destination, "w:gz", format=tarfile.GNU_FORMAT) as archive:
    archive.add(source, arcname=root_name, filter=normalize)

print("Wrote %s" % destination)
