# Claude Code Prompt — Build Tool #82: IP Subnet Calculator (CIDR)

Run after tool-shell and tools #1-81 exist. Genuinely relevant to your own
AWS/EKS networking work — a real subnet/CIDR calculator with correct
bitwise math, not an approximation.

---

```
Build the IP Subnet Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/ip-subnet-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure bitwise arithmetic on IPv4 addresses (32-bit
  values) — no library needed, but implement the actual bitwise math
  correctly (network address = IP AND subnet mask, broadcast = network OR
  inverted mask, etc.) rather than approximating with string/decimal
  arithmetic, which is error-prone for this domain.
- Design tokens as established. Addresses/values in font-mono.

STEP 1 — Register:
  { slug: 'ip-subnet-calculator', title: 'IP Subnet Calculator',
    shortDescription: 'Calculate network address, broadcast, and host range from an IP and CIDR, instantly.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['number-base-converter', 'url-encoder-decoder', 'json-formatter']. FAQ
(3-4 Q&A): what CIDR notation means (IP/prefix-length, e.g. 192.168.1.0/24),
what each computed value represents (network address, broadcast address,
usable host range, subnet mask, total/usable host count — note usable
hosts is total minus 2 for network+broadcast, except for /31 and /32 which
have special conventional handling worth explaining briefly), and the
privacy note.

STEP 3 — IpSubnetCalculator.tsx:
- Input: IP address + CIDR prefix (e.g. "192.168.1.10/24"), or IP address +
  separate subnet mask input (e.g. "255.255.255.0") as an alternative
  input mode — support both since users have the info in one form or the
  other.
- Live-computed results: network address, broadcast address, subnet mask
  (dotted-decimal and CIDR), wildcard mask, first/last usable host, total
  addresses, usable host count.
- Visual binary breakdown: show the IP and mask both in binary,
  byte-grouped, with the network/host bit boundary clearly marked — this
  is genuinely the most illuminating way to understand what a CIDR prefix
  actually does bit-wise.
- Subnet splitting (a genuinely valuable addition): given a network and a
  desired number of subnets (or desired hosts per subnet), compute and
  list the resulting subnets with their own ranges — useful for real VPC/
  network planning work.
- IP-in-subnet checker: a secondary small input where the user can check
  whether a given IP falls within the calculated network's range.
- CopyButton on each computed value.

STEP 4 — Logic separation: apps/web/app/tools/ip-subnet-calculator/utils/
subnetCalc.ts — ipToInt(ip: string): number, intToIp(int: number): string,
calculateSubnetInfo(ip: string, cidr: number): SubnetInfo (network,
broadcast, mask, wildcard, first/last host, counts — handling /31 and /32
edge cases explicitly per RFC 3021 conventions, not just applying the
generic total-minus-2 formula blindly), and splitSubnet(network: string,
cidr: number, newPrefixLength: number): SubnetInfo[]. Pure, typed, no
`any`, using 32-bit integer bitwise operations correctly (JS bitwise
operators work on 32-bit signed integers — be careful with sign handling
when the top bit is set, e.g. addresses in the 128.0.0.0-255.255.255.255
range, using `>>> 0` unsigned right shift where needed to avoid negative-
number bugs).

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm /31 and /32 are handled with their correct special-case
   semantics (per RFC 3021: /31 has no network/broadcast address, both
   addresses are usable point-to-point hosts; /32 is a single host) rather
   than the generic total-minus-2 formula, which would incorrectly show
   negative or nonsensical usable host counts for these.
2. Confirm an address with the high bit set (e.g. 192.168.1.0, which as a
   32-bit integer exceeds the signed 32-bit positive range) computes
   correctly — state the actual computed network/broadcast for a test case
   in this range, confirming no sign-related bug from JS's 32-bit signed
   bitwise operators.
3. Confirm subnet splitting produces contiguous, non-overlapping subnets
   that together exactly cover the original network range.
```

## Note
**Two genuine correctness traps here**: JavaScript's bitwise operators
treat numbers as 32-bit SIGNED integers, so IP addresses with the high bit
set (192.0.0.0 and above) can produce negative intermediate values if sign
handling isn't done carefully (unsigned right shift `>>> 0` is the fix) —
and /31 and /32 CIDR blocks have special conventional meanings that don't
follow the generic "total addresses minus 2" usable-host formula. Both are
exactly the kind of edge case that passes casual testing with a common
example like 192.168.1.0/24 but breaks on real-world inputs a network
engineer would actually encounter.
