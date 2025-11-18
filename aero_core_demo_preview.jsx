"use client";

import React, {
  useState,
  useMemo,
  useCallback,
  useContext,
  createContext,
} from "react";
import { motion } from "framer-motion";
import {
  Plane,
  Search as SearchIcon,
  Clock,
  ShieldCheck,
  CreditCard,
  BarChart3,
  Ticket as TicketIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// ================= Toast provider =================
const ToastCtx = createContext({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  toast: (_t: { title?: string; description?: string }) => {},
});

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<
    { id: number; title?: string; description?: string }[]
  >([]);

  const toast = useCallback((t: { title?: string; description?: string }) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, ...t }]);
    setTimeout(() => {
      setItems((s) => s.filter((i) => i.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed top-3 right-3 z-[9999] space-y-2">
        {items.map((i) => (
          <div
            key={i.id}
            className="min-w-[260px] max-w-[360px] rounded-2xl border bg-white/95 shadow p-3"
          >
            {i.title && (
              <div className="font-medium text-slate-900">{i.title}</div>
            )}
            {i.description && (
              <div className="text-xs text-slate-600 mt-0.5">
                {i.description}
              </div>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function useToast() {
  return useContext(ToastCtx);
}

// ================= Helpers & fake data =================
const AIRPORTS: Record<string, string> = {
  SGN: "TP.HCM (SGN)",
  HAN: "Hà Nội (HAN)",
  DAD: "Đà Nẵng (DAD)",
  PQC: "Phú Quốc (PQC)",
  CXR: "Nha Trang (CXR)",
};

const CARRIERS = [
  { code: "VN", name: "Vietnam Airlines" },
  { code: "QH", name: "Bamboo Airways" },
  { code: "VJ", name: "VietJet Air" },
];

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPNR() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  return (
    letters[rand(0, letters.length - 1)] +
    letters[rand(0, letters.length - 1)] +
    digits[rand(0, digits.length - 1)] +
    letters[rand(0, letters.length - 1)] +
    digits[rand(0, digits.length - 1)] +
    letters[rand(0, letters.length - 1)]
  );
}

function minutesToHHMM(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  // hiển thị dạng "2g05" = 2 giờ 05 phút
  return `${h}g${m.toString().padStart(2, "0")}`;
}

// --------- tiny self‑tests for helpers (dev only) ---------
function runHelperSelfTests() {
  const tests = [
    {
      name: "minutesToHHMM basic formatting",
      passed: minutesToHHMM(125) === "2g05" && minutesToHHMM(60) === "1g00",
    },
    {
      name: "randomPNR length",
      passed: randomPNR().length === 6,
    },
  ];

  if (typeof window !== "undefined") {
    (window as any).__aeroCoreHelperTests = tests;
  }

  return tests;
}

// chạy ngay khi load module (không ảnh hưởng UI, chỉ log dev)
runHelperSelfTests();

interface FlightRow {
  id: string;
  from: string;
  to: string;
  carrier: string;
  flightNo: string;
  dep: string;
  arr: string;
  duration: number;
  price: number;
  tax: number;
  refundable: boolean;
}

function generateFlights(): FlightRow[] {
  const routes: [string, string][] = [
    ["SGN", "HAN"],
    ["SGN", "DAD"],
    ["HAN", "DAD"],
    ["SGN", "PQC"],
  ];
  const flights: FlightRow[] = [];
  for (let i = 0; i < 12; i++) {
    const [from, to] = routes[rand(0, routes.length - 1)];
    const carrier = CARRIERS[rand(0, CARRIERS.length - 1)].code;
    const depH = rand(6, 22);
    const depM = ["00", "15", "30", "45"][rand(0, 3)];
    const duration = rand(65, 145);
    const basePrice = rand(650_000, 3_000_000);
    const tax = Math.round(basePrice * 0.09);
    flights.push({
      id: `F${i}-${Date.now()}`,
      from,
      to,
      carrier,
      flightNo: `${carrier}${rand(100, 899)}`,
      dep: `${depH.toString().padStart(2, "0")}:${depM}`,
      arr: `${((depH + Math.floor(duration / 60)) % 24)
        .toString()
        .padStart(2, "0")}:${((parseInt(depM) + (duration % 60)) % 60)
        .toString()
        .padStart(2, "0")}`,
      duration,
      price: basePrice + tax,
      tax,
      refundable: Math.random() > 0.4,
    });
  }
  return flights;
}

// ================= AeroCore Ticketing UI =================
function AeroCoreTicketingUIPreview() {
  const { toast } = useToast();

  const [from, setFrom] = useState("SGN");
  const [to, setTo] = useState("HAN");
  const [depart, setDepart] = useState("");
  const [roundtrip, setRoundtrip] = useState(false);
  const [retdate, setRetdate] = useState("");
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [cabin, setCabin] = useState("Economy");
  const [carrierFilter, setCarrierFilter] = useState("ALL");

  const [flights] = useState<FlightRow[]>(() => generateFlights());
  const [selected, setSelected] = useState<FlightRow | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<{
    pnr: string;
    etkt: string;
    t: number;
  } | null>(null);

  const filtered = useMemo(() => {
    let list = flights.filter((f) => f.from === from && f.to === to);
    if (carrierFilter !== "ALL") {
      list = list.filter((f) => f.carrier === carrierFilter);
    }
    return list;
  }, [flights, from, to, carrierFilter]);

  function handleIssue() {
    if (!selected) return;
    setIssuing(true);
    const pnr = randomPNR();
    const etkt = `${rand(176, 738)}-${rand(1000000000, 9999999999)}`;
    setTimeout(() => {
      setIssuing(false);
      setIssued({ pnr, etkt, t: Date.now() });
      toast({
        title: "Xuất vé thành công",
        description: `PNR ${pnr} • ETKT ${etkt}`,
      });
      setSelected(null);
    }, 900);
  }

  return (
    <div className="w-full bg-gradient-to-b from-slate-50 to-white rounded-3xl border shadow-sm overflow-hidden">
      {/* header */}
      <div className="border-b bg-white/70 backdrop-blur">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-sky-600 text-white shadow-sm">
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-semibold tracking-tight">AeroCore</div>
              <div className="text-xs text-slate-500">
                Hybrid Booking Engine • GDS + NDC + LCC
              </div>
            </div>
          </div>
          <Badge variant="outline" className="hidden md:inline-flex">
            PCI • 3DS2 • Anti‑fraud
          </Badge>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* left column: search + results */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <SearchIcon className="w-4 h-4" />
                Tìm chuyến bay
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <div className="col-span-2">
                  <Label className="text-xs">Điểm đi</Label>
                  <Select value={from} onValueChange={setFrom}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(AIRPORTS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Điểm đến</Label>
                  <Select value={to} onValueChange={setTo}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(AIRPORTS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1">
                  <Label className="text-xs">Ngày đi</Label>
                  <Input
                    type="date"
                    value={depart}
                    onChange={(e) => setDepart(e.target.value)}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="col-span-1 flex items-end">
                  <div className="w-full">
                    <Label className="text-xs">Khứ hồi</Label>
                    <div className="flex items-center gap-2 px-2 py-1 border rounded-xl">
                      <Switch
                        checked={roundtrip}
                        onCheckedChange={setRoundtrip}
                      />
                      <span className="text-xs text-slate-500">
                        {roundtrip ? "Có" : "Không"}
                      </span>
                    </div>
                  </div>
                </div>
                {roundtrip && (
                  <div className="col-span-2">
                    <Label className="text-xs">Ngày về</Label>
                    <Input
                      type="date"
                      value={retdate}
                      onChange={(e) => setRetdate(e.target.value)}
                      className="h-10 text-sm"
                    />
                  </div>
                )}

                <div className="col-span-1">
                  <Label className="text-xs">Người lớn</Label>
                  <Input
                    type="number"
                    min={1}
                    value={adults}
                    onChange={(e) =>
                      setAdults(parseInt(e.target.value || "1", 10))
                    }
                    className="h-10 text-sm"
                  />
                </div>
                <div className="col-span-1">
                  <Label className="text-xs">Trẻ em</Label>
                  <Input
                    type="number"
                    min={0}
                    value={children}
                    onChange={(e) =>
                      setChildren(parseInt(e.target.value || "0", 10))
                    }
                    className="h-10 text-sm"
                  />
                </div>
                <div className="col-span-1">
                  <Label className="text-xs">Em bé</Label>
                  <Input
                    type="number"
                    min={0}
                    value={infants}
                    onChange={(e) =>
                      setInfants(parseInt(e.target.value || "0", 10))
                    }
                    className="h-10 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Hạng ghế</Label>
                  <Select value={cabin} onValueChange={setCabin}>
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Economy">Economy</SelectItem>
                      <SelectItem value="Business">Business</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Hãng</Label>
                  <Select
                    value={carrierFilter}
                    onValueChange={setCarrierFilter}
                  >
                    <SelectTrigger className="h-10 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Tất cả</SelectItem>
                      {CARRIERS.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.code} — {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Switch defaultChecked /> Smart Cache
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch defaultChecked /> Auto Reprice
                  </div>
                </div>
                <Button className="h-9">
                  <SearchIcon className="w-4 h-4 mr-2" />
                  Tìm chuyến
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3">
            {filtered.map((f) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-slate-100">
                          <Plane className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-medium">
                            {f.carrier} {f.flightNo} • Eco
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <Badge variant="outline">GDS</Badge>
                            <span className="inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" /> 3DS2
                            </span>
                            {f.refundable && (
                              <Badge variant="outline">Hoàn huỷ</Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <div className="text-xs text-slate-500">Giờ đi</div>
                          <div className="font-medium">{f.dep}</div>
                          <div className="text-xs text-slate-500">
                            {AIRPORTS[f.from]}
                          </div>
                        </div>
                        <div className="flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-xs text-slate-500">
                              Thời gian
                            </div>
                            <div className="font-medium flex items-center gap-1 justify-center">
                              <Clock className="w-4 h-4" />
                              {minutesToHHMM(f.duration)}
                            </div>
                            <div className="text-xs text-slate-500">
                              Bay thẳng
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Giờ đến</div>
                          <div className="font-medium">{f.arr}</div>
                          <div className="text-xs text-slate-500">
                            {AIRPORTS[f.to]}
                          </div>
                        </div>
                      </div>

                      <div className="sm:w-[220px] flex sm:flex-col items-end gap-2">
                        <div className="text-right">
                          <div className="text-lg font-semibold">
                            {f.price.toLocaleString("vi-VN")}₫
                          </div>
                          <div className="text-xs text-slate-500">
                            đã gồm thuế {f.tax.toLocaleString("vi-VN")}₫
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => setSelected(f)}
                          >
                            Chọn
                          </Button>
                          <Button size="sm" variant="outline">
                            Chi tiết
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}

            {filtered.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center text-sm text-slate-500">
                  Không có chuyến phù hợp. Thử đổi điểm đi/đến hoặc ngày.
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* right column: metrics + last ticket */}
        <div className="space-y-4">
          <Card className="border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> SLA & Chỉ số
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl border bg-white">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-500">P95 Search</div>
                    <Clock className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="text-xl font-semibold mt-1">0.9s</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Smart Cache + Router
                  </div>
                </div>
                <div className="p-3 rounded-2xl border bg-white">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-500">PNR Create</div>
                    <TicketIcon className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="text-xl font-semibold mt-1">~1.1s</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Shadow PNR + async ticketing
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-500">
                Demo số liệu tĩnh để minh hoạ khả năng đáp ứng P95 &lt; 1s
                cho search và ~1s cho xuất vé.
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TicketIcon className="w-4 h-4" /> Vé gần nhất
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {issued ? (
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div>
                      PNR: <span className="font-semibold">{issued.pnr}</span>
                    </div>
                    <div>
                      ETKT: <span className="font-semibold">{issued.etkt}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Tạo lúc {new Date(issued.t).toLocaleTimeString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline">3DS2</Badge>
                    <div className="text-xs text-slate-500">
                      Thanh toán xác thực
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500">
                  Chưa có vé nào được phát hành trong phiên này.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* issue dialog */}
      {selected && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5">
            <div className="mb-3">
              <div className="text-sm font-semibold">
                Xuất vé – {selected.carrier} {selected.flightNo}
              </div>
              <div className="text-xs text-slate-500">
                {AIRPORTS[selected.from]} → {AIRPORTS[selected.to]} • {" "}
                {selected.dep} → {selected.arr} • {minutesToHHMM(selected.duration)}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div>
                <Label className="text-xs">Họ & tên</Label>
                <Input placeholder="VD: NGUYEN VAN A" className="h-9" />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input placeholder="you@email.com" className="h-9" />
              </div>
              <div>
                <Label className="text-xs">Điện thoại</Label>
                <Input placeholder="09xx..." className="h-9" />
              </div>
              <div>
                <Label className="text-xs">Thanh toán</Label>
                <Select defaultValue="card">
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="card">Thẻ (3DS2)</SelectItem>
                    <SelectItem value="wallet">Ví</SelectItem>
                    <SelectItem value="hold">Giữ chỗ rồi TT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 mt-2">
              <div className="text-xs text-slate-500">
                Giá: {" "}
                <span className="font-semibold">
                  {selected.price.toLocaleString("vi-VN")}₫
                </span>{" "}
                (đã gồm thuế)
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelected(null)}
                >
                  Đóng
                </Button>
                <Button size="sm" onClick={handleIssue} disabled={issuing}>
                  {issuing ? (
                    <span className="inline-flex items-center gap-2">
                      <Clock className="w-4 h-4 animate-spin" />
                      Đang phát hành…
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <CreditCard className="w-4 h-4" /> Xuất vé
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ================= VNA Monitoring UI =================

type RiskLevel = "low" | "medium" | "high";

interface Agent {
  code: string;
  name: string;
  city: string;
  todayTickets: number;
  revenue: number;
  focusRoute: string;
  l2b: string;
  fraudAlerts: number;
  riskLevel: RiskLevel;
  trend: number[];
}

const agentsData: Agent[] = [
  {
    code: "DL-001",
    name: "Đại lý Hà Nội",
    city: "Hà Nội",
    todayTickets: 42,
    revenue: 185_000_000,
    focusRoute: "HAN–SGN, HAN–DAD",
    l2b: "38:1",
    fraudAlerts: 0,
    riskLevel: "low",
    trend: [40, 38, 36, 35, 34, 33, 32],
  },
  {
    code: "DL-023",
    name: "Đại lý Sài Gòn",
    city: "TP.HCM",
    todayTickets: 73,
    revenue: 295_000_000,
    focusRoute: "SGN–HAN, SGN–PQC",
    l2b: "45:1",
    fraudAlerts: 1,
    riskLevel: "medium",
    trend: [50, 48, 52, 54, 55, 57, 60],
  },
  {
    code: "DL-088",
    name: "Đại lý Đà Nẵng",
    city: "Đà Nẵng",
    todayTickets: 21,
    revenue: 92_000_000,
    focusRoute: "DAD–HAN, DAD–SGN",
    l2b: "32:1",
    fraudAlerts: 0,
    riskLevel: "low",
    trend: [30, 31, 29, 28, 30, 32, 31],
  },
  {
    code: "DL-112",
    name: "Đại lý Phú Quốc",
    city: "Phú Quốc",
    todayTickets: 18,
    revenue: 77_000_000,
    focusRoute: "PQC–SGN",
    l2b: "58:1",
    fraudAlerts: 2,
    riskLevel: "high",
    trend: [60, 62, 64, 66, 70, 72, 75],
  },
];

function AgentSparkline({ values }: { values: number[] }) {
  if (!values.length) return null;

  const width = 80;
  const height = 26;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * (width - 4) + 2;
      const norm = (v - min) / span;
      const y = height - 4 - norm * (height - 8);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-20 h-7 text-sky-500"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        points={points}
      />
    </svg>
  );
}

function VNAMonitoringPreview() {
  const [timeFrame, setTimeFrame] = useState<"day" | "week" | "month">("day");

  const totals = {
    day: {
      tickets: 1284,
      revenue: 1_623_007_000,
      l2b: "41:1",
      paymentFail: "1,8%",
      fraudAlerts: 3,
    },
    week: {
      tickets: 8_540,
      revenue: 26_500_000_000,
      l2b: "44:1",
      paymentFail: "2,1%",
      fraudAlerts: 14,
    },
    month: {
      tickets: 32_400,
      revenue: 98_000_000_000,
      l2b: "47:1",
      paymentFail: "1,9%",
      fraudAlerts: 52,
    },
  } as const;

  const current = totals[timeFrame];

  return (
    <div className="w-full rounded-3xl border bg-white shadow-sm overflow-hidden">
      <header className="border-b bg-gradient-to-r from-[#002b5c] via-[#003b75] to-[#004b85]">
        <div className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold tracking-wide">
              <span className="bg-gradient-to-r from-[#fbbf24] via-[#facc15] to-[#f97316] bg-clip-text text-transparent animate-pulse">
                HỆ THỐNG VIETNAM AIRLINES GIÁM SÁT KHÔI PHỤC TOÀN BỘ ĐẠI LÝ
              </span>
            </div>
            <div className="text-[11px] text-amber-100 mt-1">
              (SA - SuperAdmin LÊ BÌNH DƯƠNG)
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 text-[11px] text-amber-100">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[#002b5c] text-[10px] font-bold shadow">
                ●
              </span>
              <span>Realtime Monitoring • 3DS2 • Anti-bot</span>
            </div>
            <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full border border-amber-300/70 bg-amber-50/10">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE · Số liệu 5 giây gần nhất</span>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 grid gap-4 md:grid-cols-5">
        {/* Dashboard tổng hợp */}
        <section className="md:col-span-2 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <div className="text-xs font-medium">Dashboard tổng hợp</div>
            <div className="inline-flex rounded-full bg-slate-100 p-1 text-[11px]">
              {(["day", "week", "month"] as const).map((tf) => (
                <button
                  key={tf}
                  className={`px-2 py-0.5 rounded-full ${
                    timeFrame === tf
                      ? "bg-white shadow text-slate-900"
                      : "text-slate-500"
                  }`}
                  onClick={() => setTimeFrame(tf)}
                >
                  {tf === "day" ? "Ngày" : tf === "week" ? "Tuần" : "Tháng"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-white p-3 flex flex-col gap-1">
              <div className="text-[11px] text-slate-500">
                Tổng vé ({
                  timeFrame === "day"
                    ? "hôm nay"
                    : timeFrame === "week"
                    ? "7 ngày gần nhất"
                    : "30 ngày gần nhất"
                })
              </div>
              <div className="text-2xl font-semibold">
                {current.tickets.toLocaleString("vi-VN")}
              </div>
              <div className="text-[11px] text-emerald-600">
                +12% so với cùng kỳ
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-3 flex flex-col gap-1">
              <div className="text-[11px] text-slate-500">
                Doanh thu ({
                  timeFrame === "day"
                    ? "VNĐ/ngày"
                    : timeFrame === "week"
                    ? "VNĐ/tuần"
                    : "VNĐ/tháng"
                })
              </div>
              <div className="text-2xl font-semibold">
                {current.revenue.toLocaleString("vi-VN")}₫
              </div>
              <div className="text-[11px] text-slate-500">
                Đối soát theo BSP/ARC, phân tách theo đại lý.
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-3 flex flex-col gap-1">
              <div className="text-[11px] text-slate-500">
                Look-to-Book toàn mạng
              </div>
              <div className="text-2xl font-semibold">{current.l2b}</div>
              <div className="text-[11px] text-slate-500">
                Ngưỡng cảnh báo: &lt; 80:1 theo tuyến / đại lý.
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-3 flex flex-col gap-1">
              <div className="text-[11px] text-slate-500">
                Lỗi thanh toán & cảnh báo
              </div>
              <div className="text-2xl font-semibold text-amber-600">
                {current.paymentFail}
              </div>
              <div className="text-[11px] text-slate-500">
                Cảnh báo gian lận: {" "}
                <span className="font-semibold text-amber-700">
                  {current.fraudAlerts}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Bảng đại lý */}
        <section className="md:col-span-3 rounded-2xl border bg-white p-3 md:p-4">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div>
              <div className="text-xs font-medium flex items-center gap-2">
                Đại lý · Giám sát realtime
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-600">
                  Top tuyến nội địa trọng điểm
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Theo dõi L2B, doanh thu, tuyến tập trung, thất bại thanh toán,
                mức độ rủi ro cho từng đại lý.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Input
                className="h-8 rounded-full border-slate-200 px-3 text-xs bg-slate-50 max-w-[180px]"
                placeholder="Tìm theo mã / tên đại lý..."
              />
              <Select defaultValue="all">
                <SelectTrigger className="h-8 rounded-full border-slate-200 px-2 text-[11px] bg-slate-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="ok">Ổn định</SelectItem>
                  <SelectItem value="warn">Cần kiểm tra</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-separate border-spacing-y-1">
              <thead>
                <tr className="text-[11px] text-slate-500">
                  <th className="text-left font-normal px-2 py-1">Mã</th>
                  <th className="text-left font-normal px-2 py-1">Đại lý</th>
                  <th className="text-left font-normal px-2 py-1">Thành phố</th>
                  <th className="text-right font-normal px-2 py-1">Vé hôm nay</th>
                  <th className="text-right font-normal px-2 py-1">Doanh thu</th>
                  <th className="text-left font-normal px-2 py-1">Tuyến tập trung</th>
                  <th className="text-right font-normal px-2 py-1">Look-to-Book</th>
                  <th className="text-center font-normal px-2 py-1">Biểu đồ</th>
                  <th className="text-right font-normal px-2 py-1">Cảnh báo</th>
                  <th className="text-center font-normal px-2 py-1">Rủi ro</th>
                </tr>
              </thead>
              <tbody>
                {agentsData.map((a) => (
                  <tr
                    key={a.code}
                    className="bg-slate-50 hover:bg-slate-100 transition-colors"
                  >
                    <td className="px-2 py-1.5 font-mono text-[11px] text-slate-700">
                      {a.code}
                    </td>
                    <td className="px-2 py-1.5">{a.name}</td>
                    <td className="px-2 py-1.5 text-slate-600">{a.city}</td>
                    <td className="px-2 py-1.5 text-right font-medium">
                      {a.todayTickets}
                    </td>
                    <td className="px-2 py-1.5 text-right font-medium">
                      {a.revenue.toLocaleString("vi-VN")}₫
                    </td>
                    <td className="px-2 py-1.5 text-slate-600">
                      {a.focusRoute}
                    </td>
                    <td className="px-2 py-1.5 text-right">{a.l2b}</td>
                    <td className="px-2 py-1.5 text-center">
                      <AgentSparkline values={a.trend} />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      {a.fraudAlerts === 0 ? (
                        <span className="inline-flex items-center justify-end gap-1 text-emerald-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          0
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-end gap-1 text-amber-600 font-medium">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          {a.fraudAlerts}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      {a.riskLevel === "low" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                          Thấp
                        </span>
                      )}
                      {a.riskLevel === "medium" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px]">
                          Trung bình
                        </span>
                      )}
                      {a.riskLevel === "high" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px]">
                          Cao
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="border-t bg-white mt-2">
        <div className="px-4 py-3 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            <span>
              Vietnam Airlines · Hệ thố
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>Hệ thống bảo mật:</span>
            <span className="font-semibold text-slate-700">
              PCI-DSS • 3DS2 • KYC • Anti-fraud
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ================= Root preview component =================

export default function AeroCoreDemoPreview() {
  const [tab, setTab] = useState<"aero" | "vna">("aero");

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-100 flex justify-center py-6 px-3">
        <div className="w-full max-w-6xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold tracking-tight">
                HỆ THỐNG QUẢN TRỊ (SA - SuperAdmin LÊ BÌNH DƯƠNG)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                
              </div>
            </div>
            <div className="inline-flex rounded-full bg-white shadow-sm p-1 text-sm">
              <button
                className={`px-3 py-1 rounded-full ${
                  tab === "aero" ? "bg-slate-900 text-white" : "text-slate-700"
                }`}
                onClick={() => setTab("aero")}
              >
                AeroCore UI
              </button