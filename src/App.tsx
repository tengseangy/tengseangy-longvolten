/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ShoppingBag, 
  Leaf, 
  CheckCircle, 
  X, 
  Send, 
  Phone, 
  MapPin, 
  FileText, 
  Settings, 
  Layers, 
  Sparkles, 
  Users, 
  Globe, 
  HelpCircle,
  TrendingUp, 
  Gift, 
  Check, 
  MessageSquare, 
  Plus, 
  Minus,
  RefreshCw,
  Bell,
  Trash2
} from "lucide-react";
import { VOLTEN_PRODUCTS } from "./data";
import { Product, OrderFormInputs, JoinMemberFormInputs, TelegramConfig } from "./types";

export default function App() {
  const [lang, setLang] = useState<"kh" | "en">("kh");
  const [products, setProducts] = useState<Product[]>(VOLTEN_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Modals state
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [isMemberSuccessOpen, setIsMemberSuccessOpen] = useState(false);
  
  // Form states
  const [orderProduct, setOrderProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [orderForm, setOrderForm] = useState<Omit<OrderFormInputs, "productId" | "productName" | "quantity">>({
    customerName: "",
    phoneOrTelegram: "",
    deliveryLocation: "",
    notes: ""
  });
  
  const [memberForm, setMemberForm] = useState<JoinMemberFormInputs>({
    fullName: "",
    phoneOrTelegram: "",
    telegramUsername: "",
    location: "",
    expressedInterest: "ចង់ដឹងពីអត្ថប្រយោជន៍ និងស្វែងយល់បន្ថែមអំពីឱកាសរកប្រាក់ចំនូលជាមួយ Volten"
  });

  // Telegram settings states (persisted in local storage or fallback to env style)
  const [telegramConfig, setTelegramConfig] = useState<TelegramConfig>({
    botToken: localStorage.getItem("volten_bot_token") || "",
    chatId: localStorage.getItem("volten_chat_id") || "",
    isActive: localStorage.getItem("volten_telegram_active") === "true"
  });
  
  const [ownerName, setOwnerName] = useState(localStorage.getItem("volten_owner_name") || "Teng Seangy");
  const [serverLogs, setServerLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [testStatus, setTestStatus] = useState<{ status: "idle" | "sending" | "success" | "error"; error?: string }>({ status: "idle" });
  const [lastSubmissionResult, setLastSubmissionResult] = useState<any>(null);

  // Load backend logs on load and when acts
  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/logs");
      if (res.ok) {
        const data = await res.json();
        setServerLogs(data.reverse());
      }
    } catch (e) {
      console.error("Error fetching notification logs:", e);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 15000);
    return () => clearInterval(interval);
  }, []);

  const saveTelegramConfig = (token: string, id: string, active: boolean, name: string) => {
    localStorage.setItem("volten_bot_token", token);
    localStorage.setItem("volten_chat_id", id);
    localStorage.setItem("volten_telegram_active", active ? "true" : "false");
    localStorage.setItem("volten_owner_name", name);
    setTelegramConfig({ botToken: token, chatId: id, isActive: active });
    setOwnerName(name);
  };

  // Categories translation
  const categories = {
    kh: [
      { id: "all", name: "ផលិតផលទាំងអស់" },
      { id: "beverage", name: "ប្រភេទភេសជ្ជៈ" },
      { id: "supplement", name: "ប្រភេទអាហារបំប៉ន" },
      { id: "liquid", name: "ភេសជ្ជៈសារធាតុរាវ" },
      { id: "special", name: "ផលិតផលពិសេស" }
    ],
    en: [
      { id: "all", name: "All Products" },
      { id: "beverage", name: "Beverages" },
      { id: "supplement", name: "Supplements" },
      { id: "liquid", name: "Liquid Elixirs" },
      { id: "special", name: "Specialized Care" }
    ]
  };

  const filteredProducts = selectedCategory === "all" 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  // Handle opening order form with preset product
  const handleOpenOrder = (product: Product) => {
    setOrderProduct(product);
    setQty(1);
    setSelectedProduct(null); // automatic close details if open
    setIsOrderOpen(true);
  };

  // Submit Order Form
  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderProduct) return;
    setLoading(true);

    const payload = {
      customerName: orderForm.customerName,
      phoneOrTelegram: orderForm.phoneOrTelegram,
      productId: orderProduct.id,
      productName: lang === "kh" ? orderProduct.nameKh : orderProduct.nameEn,
      quantity: qty,
      deliveryLocation: orderForm.deliveryLocation,
      notes: orderForm.notes,
      botToken: telegramConfig.botToken,
      chatId: telegramConfig.chatId
    };

    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const result = await res.json();
        setLastSubmissionResult(result);
        setIsOrderOpen(false);
        setIsSuccessOpen(true);
        fetchLogs();
        
        // Reset form except name and phone to save purchase speed for next time
        setOrderForm(prev => ({
          ...prev,
          deliveryLocation: "",
          notes: ""
        }));
      } else {
        alert("ការបញ្ជូនទិន្នន័យមានបញ្ហា។ សូមសាកល្បងម្តងទៀត!");
      }
    } catch (err) {
      console.error(err);
      alert("មានបញ្ហាការតភ្ជាប់ទៅកាន់ម៉ាស៊ីនបម្រើ។");
    } finally {
      setLoading(false);
    }
  };

  // Submit Membership Registration Form
  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      fullName: memberForm.fullName,
      phoneOrTelegram: memberForm.phoneOrTelegram,
      telegramUsername: memberForm.telegramUsername,
      location: memberForm.location,
      expressedInterest: memberForm.expressedInterest,
      botToken: telegramConfig.botToken,
      chatId: telegramConfig.chatId
    };

    try {
      const res = await fetch("/api/join-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const result = await res.json();
        setLastSubmissionResult(result);
        setIsMemberSuccessOpen(true);
        fetchLogs();
        
        // Reset member form
        setMemberForm({
          fullName: "",
          phoneOrTelegram: "",
          telegramUsername: "",
          location: "",
          expressedInterest: "ចង់ដឹងពីអត្ថប្រយោជន៍ និងស្វែងយល់បន្ថែមអំពីឱកាសរកប្រាក់ចំនូលជាមួយ Volten"
        });
      } else {
        alert("បញ្ជូនព័ត៌មានសមាជិកមិនបានរៀបរយ។");
      }
    } catch (err) {
      console.error(err);
      alert("កំហុសក្នុងការតភ្ជាប់ប្រព័ន្ធ។");
    } finally {
      setLoading(false);
    }
  };

  // Test telegram service
  const handleTestTelegram = async () => {
    if (!telegramConfig.botToken || !telegramConfig.chatId) {
      setTestStatus({ status: "error", error: lang === "kh" ? "សូមបញ្ចូល Bot Token និង Chat ID" : "Please input Bot Token and Chat ID" });
      return;
    }
    setTestStatus({ status: "sending" });

    try {
      const res = await fetch("/api/telegram-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botToken: telegramConfig.botToken,
          chatId: telegramConfig.chatId
        })
      });

      if (res.ok) {
        setTestStatus({ status: "success" });
        fetchLogs();
        setTimeout(() => setTestStatus({ status: "idle" }), 5000);
      } else {
        const errData = await res.json();
        setTestStatus({ status: "error", error: errData.telegramError || "Invalid Token / Chat ID response" });
      }
    } catch (e: any) {
      setTestStatus({ status: "error", error: e.message || "Network Error" });
    }
  };

  // Clear system logs
  const handleClearLogs = async () => {
    if (!confirm(lang === "kh" ? "តើអ្នកពិតជាចង់លុបប្រវត្តិទាំងនេះមែនទេ?" : "Are you sure you want to clear histories?")) return;
    try {
      const res = await fetch("/api/logs/clear", { method: "POST" });
      if (res.ok) {
        fetchLogs();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f12] text-gray-200 selection:bg-[#d4af37] selection:text-[#0d0f12]">
      {/* Top Banner Delivery Notification */}
      <div className="bg-gradient-to-r from-amber-600 via-[#d4af37] to-amber-600 py-1.5 px-4 text-center text-xs font-semibold text-gray-950 flex justify-center items-center gap-2">
        <Bell className="w-3.5 h-3.5 animate-bounce" />
        <span>
          {lang === "kh" 
            ? "🚚 ដឹកជញ្ជូនរហ័សទូទាំង ២៥ខេត្ត/ក្រុង ប្រកបដោយសុវត្ថិភាពខ្ពស់! ប្រឹក្សាយោបល់ឥតគិតថ្លៃ" 
            : "🚚 Fast and Secure Shipping Nationwide 25 Cities/Provinces! Free Consultation"}
        </span>
      </div>

      {/* Main Luxury Header Navigation Bar */}
      <header className="border-b border-gray-800/80 bg-[#0f1217]/95 backdrop-blursticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            {/* Logo Brand Identity */}
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#d4af37] to-amber-600 shadow-lg shadow-amber-500/10">
                <Leaf className="w-6 h-6 text-gray-950" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 text-[8px] font-bold text-gray-950 items-center justify-center">KH</span>
                </span>
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-wider text-white flex items-center gap-1.5">
                  VOLTEN <span className="text-[#d4af37]">Cambodia</span>
                </h1>
                <p className="text-[10px] sm:text-xs text-gray-400 font-medium">
                  {lang === "kh" ? "សាខាផ្លូវការនាំចូលពីប្រទេសម៉ាឡេស៊ី" : "Official Malaysian Dietary Supplements Partner"}
                </p>
              </div>
            </div>

            {/* Quick Actions Header Controls */}
            <div className="flex items-center gap-3">
              {/* Language Switcher Button */}
              <button 
                onClick={() => setLang(lang === "kh" ? "en" : "kh")}
                className="flex items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:border-[#d4af37] hover:text-white transition duration-200"
                id="btn-lang"
                title="សាកល្បងប្តូរភាសា / Switch Language"
              >
                <Globe className="w-4 h-4 text-[#d4af37]" />
                <span>{lang === "kh" ? "EN" : "ខ្មែរ"}</span>
              </button>

              {/* Bot configuration settings trigger button */}
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-1.5 text-xs text-gray-300 hover:border-[#d4af37] hover:text-white transition duration-200"
                id="btn-telegram-settings"
                title="កំណត់ប្រព័ន្ធស្វ័យប្រវត្តិកែប្រែ Telegram"
              >
                <Settings className="w-4 h-4 animate-spin-slow text-amber-400" />
                <span className="hidden sm:inline font-semibold">{lang === "kh" ? "កំណត់ប្រព័ន្ធ" : "System Settings"}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Welcome Showcase Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#11141c] via-[#0d0f12] to-[#0d0f12] py-16 sm:py-24">
        {/* Abstract decorative backgrounds */}
        <div className="absolute top-1/4 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-500/5 blur-3xl"></div>
        <div className="absolute top-10 right-10 -z-10 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl"></div>

        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 py-1.5 text-xs text-[#d4af37] mb-6">
            <Sparkles className="w-4 h-4" />
            <span>{lang === "kh" ? "សុខភាពល្អ និងភាពស្វ័យប្រវត្តិតេឡេក្រាមប្រណីត" : "Optimal Health & Telegram Automated Order Engine"}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            {lang === "kh" ? "អាហារបំប៉នធម្មជាតិគុណភាពខ្ពស់ " : "Premium Herbal Supplements From "}
            <span className="bg-gradient-to-r from-[#d4af37] via-amber-400 to-amber-500 bg-clip-text text-transparent">
              {lang === "kh" ? "វ៉ុលថេន ម៉ាឡេស៊ី" : "VOLTEN Malaysia"}
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-sm sm:text-base text-gray-400 leading-relaxed mb-8">
            {lang === "kh" 
              ? "ស្វែងរកផលិតផលសុខភាពលំដាប់ពិភពលោកចម្រាញ់ផ្តោតចេញពី ខ្ញីខ្មៅគុណភាពខ្ពស់ (Black Ginger)។ ប្រឡងជាប់ស្តង់ដារគុណភាពអន្តរជាតិ សុវត្ថិភាពខ្ពស់ និងផ្តល់អត្ថប្រយោជន៍ដ៏ពិតប្រាកដជូនគ្រួសារលោកអ្នក។" 
              : "Discover world-class herbal nutrition products powered by elite Black Ginger extracts. Certified with international HACCP & MeSTI standards ensuring deep wellness defense."}
          </p>

          {/* Core Trust Indicators */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-6 border-t border-gray-800/60 text-left">
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-900/30">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">{lang === "kh" ? "ស្ដង់ដារកំពូល HACCP" : "HACCP Certified"}</h4>
                <p className="text-[10px] text-gray-500">{lang === "kh" ? "សុវត្ថិភាពចំណីអាហារសកល" : "Global Food Safety Standard"}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-900/30">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">{lang === "kh" ? "សញ្ញាបត្រម៉ាឡេស៊ី MeSTI" : "MeSTI Quality"}</h4>
                <p className="text-[10px] text-gray-500">{lang === "kh" ? "ក្រសួងសុខាភិបាលម៉ាឡេស៊ី" : "Malaysia MOH Standard"}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-900/30">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">{lang === "kh" ? "ស្វ័យប្រវត្តិតេឡេក្រាម" : "Telegram Automation"}</h4>
                <p className="text-[10px] text-gray-500">{lang === "kh" ? "បញ្ជាទិញរហ័ស ព័ត៌មានភ្លាមៗ" : "Instant updates secure"}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-900/30">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white">{lang === "kh" ? "សមាជិកប្រឹក្សា ២៤/៧" : "24/7 Agent Help"}</h4>
                <p className="text-[10px] text-gray-500">{lang === "kh" ? "ដឹកនាំដោយកញ្ញា Teng Seangy" : "Consulted by Teng Seangy"}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Store Area */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="border-t border-gray-800/80 pt-10">
          
          {/* Header Area Filter Navigation */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                <ShoppingBag className="w-5.5 h-5.5 text-[#d4af37]" />
                <span>{lang === "kh" ? "កាតាឡុកផលិតផលទាំង ១០ប្រភេទ" : "Our 10 Premium Products"}</span>
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                {lang === "kh" 
                  ? "សូមចុចលើផ្ទាំងរូបភាពផលិតផល ដើម្បីមើលព័ត៌មានលម្អិតគ្រឿងផ្សំ គុណប្រយោជន៍ និងចុចបញ្ជាទិញបានភ្លាមៗ។" 
                  : "Click any product image to see ingredients, usage, health benefits, and submit instant orders."}
              </p>
            </div>
            
            {/* Filter categories segment */}
            <div className="flex flex-wrap gap-1.5 bg-gray-900/80 p-1 rounded-xl border border-gray-800">
              {categories[lang].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg transition duration-200 cursor-pointer ${
                    selectedCategory === cat.id 
                      ? "bg-gradient-to-r from-amber-500 to-[#d4af37] text-gray-950 shadow-md" 
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Shelf Grid */}
          <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-x-8">
            {filteredProducts.map((product) => (
              <div 
                key={product.id} 
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-800/80 bg-[#11141b] hover:border-amber-500/40 hover:shadow-xl hover:shadow-amber-500/5 transition duration-300"
                id={`card-${product.id}`}
              >
                {/* Image Showcase Container */}
                <div 
                  onClick={() => setSelectedProduct(product)}
                  className="relative aspect-3/4 max-h-80 w-full overflow-hidden bg-gray-900/80 cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={lang === "kh" ? product.nameKh : product.nameEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Luxury Gradient Dark overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent opacity-60"></div>
                  
                  {/* Dynamic Badge for products */}
                  {(product.badgeKh || product.badgeEn) && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-amber-500/90 px-2 py-1 text-[10px] font-bold uppercase text-gray-950 tracking-wider shadow">
                      <Sparkles className="w-3 h-3" />
                      {lang === "kh" ? product.badgeKh : product.badgeEn}
                    </span>
                  )}

                  {/* Price Tag Overlay on screen */}
                  <div className="absolute bottom-3 right-3 rounded-xl border border-amber-500/40 bg-gray-950/90 py-1.5 px-3 backdrop-blur-sm self-end">
                    <span className="text-xs text-[#d4af37] font-semibold">{lang === "kh" ? "តម្លៃពិសេស" : "Offered Price"}</span>
                    <p className="text-lg font-black text-white leading-none mt-0.5">${product.price.toFixed(2)}</p>
                  </div>
                </div>

                {/* Card Description Elements */}
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[9px] uppercase tracking-wider text-[#d4af37] font-bold mb-1 block">
                    {product.category === "beverage" ? (lang === "kh" ? "ភេសជ្ជៈសុខភាព" : "Healthy Beverage") : 
                     product.category === "supplement" ? (lang === "kh" ? "គ្រាប់អាហារបំប៉ន" : "Wellness Supplement") :
                     product.category === "liquid" ? (lang === "kh" ? "សារធាតុរាវប្រណីត" : "Liquid Tonic") :
                     (lang === "kh" ? "ការថែទាំពិសេស" : "Specialized Care")}
                  </span>
                  
                  {/* Clicking names also triggers details */}
                  <h3 
                    onClick={() => setSelectedProduct(product)}
                    className="text-sm font-bold text-white group-hover:text-[#d4af37] transition duration-200 cursor-pointer min-h-10 leading-snug line-clamp-2"
                  >
                    {lang === "kh" ? product.nameKh : product.nameEn}
                  </h3>

                  <p className="text-xs text-gray-400 mt-2 line-clamp-2 font-medium flex-1">
                    {lang === "kh" ? product.shortDescKh : product.shortDescEn}
                  </p>

                  <div className="mt-4 pt-4 border-t border-gray-800/60 flex items-center gap-2">
                    {/* View details button triggers detailed modal */}
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="flex-1 rounded-lg border border-gray-800 bg-gray-900/40 py-2 text-center text-xs font-semibold text-gray-300 hover:border-[#d4af37] hover:text-white transition duration-200 cursor-pointer"
                    >
                      {lang === "kh" ? "ព័ត៌មានលម្អិត" : "Details"}
                    </button>
                    {/* Instant Order Button */}
                    <button
                      onClick={() => handleOpenOrder(product)}
                      className="flex-1 rounded-lg bg-gradient-to-r from-amber-500 to-[#d4af37] py-2 text-center text-xs font-extrabold text-gray-950 hover:from-amber-400 hover:to-amber-500 shadow-md shadow-amber-500/10 cursor-pointer"
                    >
                      {lang === "kh" ? "បញ្ជាទិញឥឡូវ" : "Order Now"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Member Invitation Board Section (ព័ត៌មានប្រកាសដល់អ្នកទិញ ឬអតិថិជនណាដែលចង់ចូលរួមចុះឈ្មោះជាសមាជិកថ្មី) */}
        <section className="mt-24 rounded-3xl border border-amber-500/20 bg-gradient-to-br from-[#121620] via-[#0d0f14] to-[#121620] overflow-hidden p-6 sm:p-10 lg:p-12 shadow-2xl relative">
          <div className="absolute top-0 right-0 h-40 w-40 bg-amber-500/5 blur-2xl rounded-full"></div>
          <div className="absolute bottom-0 left-0 h-40 w-40 bg-[#d4af37]/5 blur-2xl rounded-full"></div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Khmer Text Board and Instructions */}
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-[#d4af37]">
                <Users className="w-3.5 h-3.5" />
                <span>{lang === "kh" ? "សេចក្តីប្រកាសពិសេសពីអ្នកចាត់ចែង" : "Special Brand Announcement"}</span>
              </span>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {lang === "kh" ? "ឱកាសចុះឈ្មោះជាសមាជិកគ្រួសារ " : "Join the VOLTEN Cambodia Team with "}
                <span className="text-[#d4af37]">VOLTEN Cambodia</span>
              </h2>

              <p className="text-sm text-gray-300 leading-relaxed">
                {lang === "kh" 
                  ? `ប្រកាសជូនដំណឹងដល់អតិថិជន និងបងប្អូនទាំងអស់ដែលមានបំណងចង់ចុះឈ្មោះជាសមាជិកថ្មី ឬបង្កើតអាជីវកម្មផ្ទាល់ខ្លួនជាមួយប្រេន វ៉ុលថេន ម៉ាឡេស៊ី។ លោកអ្នកអាចចុះឈ្មោះចូលតាមរយៈឈ្មោះរបស់ខ្ញុំ ${ownerName} (តំណាងចែកចាយប្រចាំការប្រទេសកម្ពុជា)។`
                  : `Calling all valued customers and business partners interested in listing as registered members or creating your own high-yield agency business with VOLTEN Malaysia. You can join directly under my registration group ${ownerName} (Official Distribution Head Cambodian Branch).`}
              </p>

              <p className="text-sm text-gray-400">
                {lang === "kh"
                  ? "ខ្ញុំនឹងទាក់ទងត្រឡប់ទៅរកលោកអ្នកដោយផ្ទាល់ ដើម្បីការពិភាក្សា និងពន្យល់ពីផលប្រយោជន៍ដ៏អស្ចារ្យ ថ្នាក់បណ្តុះបណ្តាលលក់អនឡាញ កម្រៃជើងសារខ្ពស់ (Commissions) និងអំណោយលើកទឹកចិត្តជាច្រើន!"
                  : "I will contact you directly to share our lucrative reward structures, provide health consulting details, professional e-commerce sales tutorials, global incentives, and starter packs benefits!"}
              </p>

              {/* Core Member Benefits Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                <div className="flex items-center gap-3 text-xs font-semibold text-gray-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 text-[#d4af37]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>{lang === "kh" ? "តម្លៃទិញដុំ និងចំណេញខ្ពស់" : "Wholesale Wholesale Pricing"}</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-gray-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 text-[#d4af37]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>{lang === "kh" ? "បណ្តុះបណ្តាលការលក់ឥតគិតថ្លៃ" : "Free Sales & Digital Training"}</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-gray-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 text-[#d4af37]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>{lang === "kh" ? "ប្រាក់បន្ថែម និងគម្រោងរង្វាន់មាស" : "Bonuses & Gold Incentives"}</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-gray-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 text-[#d4af37]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span>{lang === "kh" ? "ស្របច្បាប់ និងមានប្រព័ន្ធដឹកជញ្ជូនរៀបចំរួច" : "Legally Compliant with Setup Logistics"}</span>
                </div>
              </div>
            </div>

            {/* Registration Input Form Container */}
            <div className="lg:col-span-5 bg-gray-950/80 p-5 sm:p-6 rounded-2xl border border-gray-800">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 pb-3 border-b border-gray-850">
                <FileText className="w-4.5 h-4.5 text-[#d4af37]" />
                <span>{lang === "kh" ? "បំពេញទម្រង់ចុះឈ្មោះសមាជិក" : "Join Member Interest Registration"}</span>
              </h3>

              <form onSubmit={handleMemberSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    {lang === "kh" ? "ឈ្មោះពេញ (Khmer/English)" : "Full Name"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.fullName}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, fullName: e.target.value }))}
                    placeholder="ឧ. សៀង ធីតា / Shian Tida"
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    {lang === "kh" ? "លេខទូរស័ព្ទ ឬ លេខតេឡេក្រាម" : "Phone or Telegram Link"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={memberForm.phoneOrTelegram}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, phoneOrTelegram: e.target.value }))}
                    placeholder="ឧ. 095 123 456 ឬ Link Telegram"
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                      {lang === "kh" ? "តេឡេក្រាម Username" : "Telegram Username"}
                    </label>
                    <input
                      type="text"
                      value={memberForm.telegramUsername}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, telegramUsername: e.target.value }))}
                      placeholder="@username123"
                      className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                      {lang === "kh" ? "ទីតាំង / ខេត្ត-ក្រុង" : "Location"} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={memberForm.location}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="ភ្នំពេញ ឬខេត្តកំពង់ចាម..."
                      className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">
                    {lang === "kh" ? "ចំណាប់អារម្មណ៍របស់អ្នក" : "Your Interest Details"}
                  </label>
                  <textarea
                    rows={2}
                    value={memberForm.expressedInterest}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, expressedInterest: e.target.value }))}
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#d4af37] to-amber-500 py-3 text-xs font-extrabold text-gray-950 hover:from-amber-400 hover:to-amber-500 shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 transition duration-200"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-gray-950" />
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-gray-950" />
                      <span>{lang === "kh" ? "ដាក់ឈ្មោះរបស់ខ្ញុំដើម្បីទាក់ទង" : "Submit Registration Request"}</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-gray-500 text-center">
                  {lang === "kh" ? "យើងខ្ញុំរក្សាការសម្ងាត់ព័ត៌មានរបស់អ្នកជានិច្ច!" : "We protect your data privacy at all times."}
                </p>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* --- MODAL 1: Product Details Modal --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-[#11141b] rounded-3xl border border-gray-800/80 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            
            {/* Close Button on top corner */}
            <button 
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-gray-900/90 text-gray-400 hover:text-white border border-gray-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Scrollable Layout Body */}
            <div className="overflow-y-auto p-6 sm:p-8 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Column left - Large Product Visual Image */}
                <div className="md:col-span-5 space-y-4">
                  <div className="relative aspect-3/4 w-full overflow-hidden rounded-2xl border border-gray-800 bg-gray-950">
                    <img 
                      src={selectedProduct.image} 
                      alt={selectedProduct.nameKh} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center" 
                    />
                    
                    {/* Badge Overlay */}
                    {(selectedProduct.badgeKh || selectedProduct.badgeEn) && (
                      <span className="absolute top-3 left-3 inline-dash rounded bg-amber-500 px-2 py-0.5 text-[9px] font-bold uppercase text-gray-950">
                        {lang === "kh" ? selectedProduct.badgeKh : selectedProduct.badgeEn}
                      </span>
                    )}

                    <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-gray-950/90 border border-amber-500/20 p-2 text-center backdrop-blur-sm">
                      <span className="text-[10px] text-[#d4af37] uppercase tracking-wider font-extrabold">{lang === "kh" ? "តម្លៃឯកតា" : "Standard Retail Price"}</span>
                      <p className="text-xl font-black text-white">${selectedProduct.price.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  {/* Small packaging description box */}
                  <div className="p-3 bg-gray-900/30 rounded-xl border border-gray-800/60 text-xs">
                    <span className="text-gray-500 block font-bold uppercase text-[9px] mb-1">{lang === "kh" ? "បរិមាណវេចខ្ចប់" : "Packaging Unit"}</span>
                    <p className="text-gray-300 font-semibold">{lang === "kh" ? selectedProduct.packagingKh : selectedProduct.packagingEn}</p>
                  </div>
                </div>

                {/* Column right - Health Benefits, Ingredients, Usage */}
                <div className="md:col-span-7 space-y-6">
                  <div>
                    <span className="inline-flex rounded bg-amber-500/10 border border-amber-400/20 px-2 py-0.5 text-[9px] font-bold text-[#d4af37] tracking-wider mb-2">
                      VOLTEN MALAYSIA HEALTH
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold text-white">
                      {lang === "kh" ? selectedProduct.nameKh : selectedProduct.nameEn}
                    </h2>
                  </div>

                  {/* Comprehensive detailed description text */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#d4af37] mb-2">{lang === "kh" ? "អំពីផលិតផលលម្អិត" : "Product Biography"}</h4>
                    <p className="text-xs sm:text-sm text-gray-300 leading-relaxed bg-[#0d1015] p-3 rounded-xl border border-gray-900">
                      {lang === "kh" ? selectedProduct.descriptionKh : selectedProduct.descriptionEn}
                    </p>
                  </div>

                  {/* Grid for benefits and ingredients */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Benefits section */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-[#d4af37]" />
                        <span>{lang === "kh" ? "អត្ថប្រយោជន៍ចំពោះសុខភាព" : "Core Benefits"}</span>
                      </h4>
                      <ul className="space-y-1.5">
                        {(lang === "kh" ? selectedProduct.benefitsKh : selectedProduct.benefitsEn).map((b, i) => (
                          <li key={i} className="text-xs text-gray-400 flex items-start gap-1">
                            <span className="text-amber-500 mt-1 shrink-0">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Ingredients section */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-[#d4af37]" />
                        <span>{lang === "kh" ? "គ្រឿងផ្សំជាធាតុផ្សំចម្បង" : "Main Ingredients"}</span>
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {(lang === "kh" ? selectedProduct.ingredientsKh : selectedProduct.ingredientsEn).map((ing, idx) => (
                          <span key={idx} className="text-[10px] font-semibold bg-gray-900 text-gray-300 py-1 px-2 rounded-md border border-gray-800">
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* How to use guidelines */}
                  <div className="pt-4 border-t border-gray-800/60">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#d4af37] mb-2">{lang === "kh" ? "ការណែនាំអំពីរបៀបប្រើប្រាស់" : "Directions of Usage"}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed font-medium bg-gray-900/40 p-3 rounded-xl">
                      {lang === "kh" ? selectedProduct.howToUseKh : selectedProduct.howToUseEn}
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="bg-[#0f1217] border-t border-gray-800/80 p-4 flex gap-3 justify-end rounded-b-3xl">
              <button
                onClick={() => setSelectedProduct(null)}
                className="rounded-xl border border-gray-800 px-5 py-2.5 text-xs font-semibold text-gray-400 hover:text-white transition duration-200 cursor-pointer"
              >
                {lang === "kh" ? "ត្រឡប់ក្រោយ" : "Go Back"}
              </button>
              <button
                onClick={() => handleOpenOrder(selectedProduct)}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-[#d4af37] px-6 py-2.5 text-xs font-extrabold text-gray-950 hover:from-amber-400 shadow-md shadow-amber-500/10 flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-gray-950" />
                <span>{lang === "kh" ? "បញ្ជាទិញឥឡូវនេះ" : "Order This Product"}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL 2: Order Information Form --- */}
      {isOrderOpen && orderProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-[#11141b] rounded-3xl border border-gray-800 shadow-2xl overflow-hidden md:max-h-[92vh] flex flex-col">
            
            <button 
              onClick={() => setIsOrderOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-gray-900/90 text-gray-400 hover:text-white border border-gray-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header Form Title */}
            <div className="p-6 border-b border-gray-800 bg-gray-900/30 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#d4af37]/10 flex items-center justify-center text-[#d4af37]">
                <ShoppingBag className="w-5 h-5 text-[#d4af37]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{lang === "kh" ? "បំពេញព័ត៌មានបញ្ជាទិញ" : "Direct Purchase Form"}</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">{lang === "kh" ? "ប្រព័ន្ធនឹងផ្ញើសារស្វ័យប្រវត្តិចូលតេឡេក្រាមភ្លាមៗ" : "Order will be auto-dispatched via secure Telegram bot"}</p>
              </div>
            </div>

            {/* Scrollable Form Area */}
            <form onSubmit={handleOrderSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Product Selection Preview Header */}
              <div className="flex items-center gap-3 p-3 bg-[#0d0f14] rounded-2xl border border-gray-850">
                <img 
                  src={orderProduct.image} 
                  alt={orderProduct.nameKh} 
                  className="h-14 w-14 object-cover rounded-xl border border-gray-800" 
                />
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-white line-clamp-1">{lang === "kh" ? orderProduct.nameKh : orderProduct.nameEn}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-bold text-[#d4af37]">${orderProduct.price.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-500 font-semibold">{lang === "kh" ? "ក្នុង ១ប្រអប់" : "Per Unit"}</span>
                  </div>
                </div>
              </div>

              {/* Quantity Select Engine */}
              <div className="flex items-center justify-between p-3 bg-gray-900/10 rounded-xl border border-gray-800/60">
                <span className="text-xs font-semibold text-gray-300">{lang === "kh" ? "ជ្រើសរើសចំនួនកញ្ចប់/ប្រអប់:" : "Select Quantity:"}</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setQty(q => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-lg border border-gray-800 bg-gray-950 text-gray-400 hover:text-white flex items-center justify-center hover:border-amber-500/40 transition duration-150 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-black text-white">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(q => q + 1)}
                    className="h-8 w-8 rounded-lg border border-gray-800 bg-gray-950 text-gray-400 hover:text-white flex items-center justify-center hover:border-amber-500/40 transition duration-150 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Customer Info Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  {lang === "kh" ? "ឈ្មោះរបស់លោកអ្នក" : "Your Full Name"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    👤
                  </span>
                  <input
                    type="text"
                    required
                    value={orderForm.customerName}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, customerName: e.target.value }))}
                    placeholder={lang === "kh" ? "សូមបញ្ចូលឈ្មោះពិត" : "Enter your full name"}
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 pl-10 pr-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Customer Info Phone / Telegram username */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  {lang === "kh" ? "លេខទូរស័ព្ទ ឬ គណនីតេឡេក្រាម (Link / Username)" : "Phone Number or Telegram link"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                  </span>
                  <input
                    type="text"
                    required
                    value={orderForm.phoneOrTelegram}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, phoneOrTelegram: e.target.value }))}
                    placeholder={lang === "kh" ? "ឧ. 095 123 456 ឬ @name" : "e.g. 095 123 456 or @telegramname"}
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 pl-10 pr-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Shipping Address / Location */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  {lang === "kh" ? "ទីតាំងសម្រាប់ដឹកជញ្ជូន (ខេត្ត, ស្រុក, ផ្ទះ...)" : "Detailed Delivery Location"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute top-3 left-3">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  </span>
                  <textarea
                    required
                    rows={3}
                    value={orderForm.deliveryLocation}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, deliveryLocation: e.target.value }))}
                    placeholder={lang === "kh" ? "ឧ. ផ្ទះលេខ ១២ ផ្លូវព្រះនរោត្តម សង្កាត់វត្តភ្នំ ភ្នំពេញ..." : "Provide exact village, street, building number or city district."}
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 pl-10 pr-3 text-xs text-white focus:border-[#d4af37] focus:outline-none resize-none"
                  ></textarea>
                </div>
              </div>

              {/* Special instructions */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  {lang === "kh" ? "ព័ត៌មានបន្ថែម ឬសំណូមពរពិសេស (ជម្រើសចិត្ត)" : "Additional Notes / Special Requests (Optional)"}
                </label>
                <input
                  type="text"
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder={lang === "kh" ? "ងាយស្រួលទាក់ទងម៉ោងណា ឬដឹកជញ្ជូនរហ័ស..." : "Deliver on business hours, call first..."}
                  className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              {/* Grand Total Show calculation */}
              <div className="pt-3 border-t border-gray-800/65 flex justify-between items-center">
                <span className="text-xs font-semibold text-gray-400">{lang === "kh" ? "ប្រាក់ត្រូវទូទាត់សរុប:" : "Grand Total Amount:"}</span>
                <span className="text-xl font-black text-[#d4af37]">${(orderProduct.price * qty).toFixed(2)}</span>
              </div>
              
              {/* Alert status reminder */}
              {!telegramConfig.botToken && (
                <div className="p-3 bg-amber-500/10 border border-amber-400/20 rounded-xl">
                  <p className="text-[10px] text-amber-300 leading-relaxed">
                    ⚙️ <b>កំណត់ចំណាំប្រព័ន្ធ:</b> ប្រព័ន្ធ Telegram Bot ពិតប្រាកដមិនទាន់រៀបចំសោរ Token នៅក្នុងជម្រើសទេ។ ការបញ្ជាទិញនឹងត្រូវដំណើរការជា <b>Simulation mode</b> ដ៏ពេញលេញ បង្ហាញកូដវិក្កយបត្រ និងផ្តល់តំណភ្ជាប់ដើម្បីផ្ញើផ្ទាល់។ ដើម្បីតភ្ជាប់ Telegram ពេញលេញ សូមចុច <b>"កំណត់ប្រព័ន្ធ"</b> ខាងលើ។
                  </p>
                </div>
              )}
            </form>

            {/* Bottom Actions Submit */}
            <div className="bg-[#0f1217] border-t border-gray-800 p-4 flex gap-3 justify-end rounded-b-3xl">
              <button
                type="button"
                onClick={() => setIsOrderOpen(false)}
                className="rounded-xl border border-gray-800 px-5 py-2.5 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
              >
                {lang === "kh" ? "បោះបង់" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleOrderSubmit}
                disabled={loading}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-[#d4af37] px-6 py-2.5 text-xs font-extrabold text-gray-950 hover:from-amber-400 shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-gray-950" />
                ) : (
                  <>
                    <Send className="w-4 h-4 text-gray-950" />
                    <span>{lang === "kh" ? "បញ្ជូនទិន្នន័យបញ្ជាទិញ" : "Submit & Auto-Send"}</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL 3: Success Buy Receipt Dialog & Telegram Deep links --- */}
      {isSuccessOpen && lastSubmissionResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl bg-[#11141b] rounded-3xl border border-emerald-500/20 shadow-2xl p-6 sm:p-8 space-y-6">
            
            <div className="text-center space-y-2">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white">{lang === "kh" ? "បានបញ្ជាទិញដោយជោគជ័យ!" : "Order Dispatched Successfully!"}</h3>
              <p className="text-xs text-gray-405 leading-relaxed">
                {lang === "kh" 
                  ? "អរគុណសម្រាប់ការគាំទ្រប្រេនវ៉ុលថេន។ ព័ត៌មានខាងក្រោមត្រូវបានចងក្រង និងផ្ញើស្វ័យប្រវត្តិកម្មរួចរាល់ហើយ។" 
                  : "Thank you for supporting VOLTEN products. Your order record has been formatted and automated."}
              </p>
            </div>

            {/* Receipt Box styled */}
            <div className="bg-gray-950 p-4 rounded-2xl border border-gray-900 font-mono text-xs text-gray-300 space-y-2 relative">
              <div className="absolute top-2 right-2 rounded bg-amber-500/10 border border-amber-500/20 py-0.5 px-2 text-[8px] text-[#d4af37] font-bold">
                {lastSubmissionResult.orderId}
              </div>
              <h4 className="font-bold border-b border-gray-900 pb-2 text-[10px] text-gray-500 tracking-wider">RECEIPT SUMMARY</h4>
              <p>📌 <b>ផលិតផល:</b> {lang === "kh" ? orderProduct?.nameKh : orderProduct?.nameEn}</p>
              <p>🔢 <b>ចំនួន:</b> {qty} កញ្ចប់/ប្រអប់</p>
              <p>💵 <b>តម្លៃសរុប:</b> <span className="text-[#d4af37] font-bold">${(orderProduct!.price * qty).toFixed(2)}</span></p>
              <p>👤 <b>អតិថិជន:</b> {orderForm.customerName}</p>
              <p>📞 <b>ទំនាក់ទំនង:</b> {orderForm.phoneOrTelegram}</p>
              <p className="line-clamp-2">📍 <b>ទីតាំង:</b> {orderForm.deliveryLocation}</p>
            </div>

            {/* Telegram logs feedback preview */}
            <div className="p-3 bg-gray-900/30 rounded-xl border border-gray-850 space-y-1.5">
              <span className="text-[9px] uppercase tracking-wider text-amber-500 font-bold block">
                {lang === "kh" ? "⚙️ សារស្វ័យប្រវត្តិកម្មតេឡេក្រាមទៅកាន់ម្ចាស់ហាង និងអ្នកទិញ:" : "⚙️ Bot Automated Messages dispatched:"}
              </span>
              <div className="text-[10px] text-gray-400 bg-gray-950 p-2 rounded-lg max-h-24 overflow-y-auto whitespace-pre-wrap leading-relaxed font-mono">
                {lastSubmissionResult.ownerMessage}
              </div>
            </div>

            {/* Actions: Open WhatsApp/Telegram, or Telegram Confirmation Link */}
            <div className="space-y-3">
              {/* Core Telegram deep link to confirm with buyer */}
              <a
                href={`https://t.me/share/url?url=https://volten-cambodia.com&text=${encodeURIComponent(lastSubmissionResult.buyerMessage)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-sky-500 py-3 text-xs font-extrabold text-white hover:opacity-90 flex items-center justify-center gap-2 shadow-lg shadow-blue-500/10 text-center"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{lang === "kh" ? "ចុចផ្ញើវិក្កយបត្រនេះទៅកាន់តេឡេក្រាមរបស់ខ្ញុំ" : "Click to Send Receipt to My Telegram Account"}</span>
              </a>

              <button
                onClick={() => setIsSuccessOpen(false)}
                className="w-full rounded-xl bg-gray-900 border border-gray-800 py-2.5 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
              >
                {lang === "kh" ? "បិទផ្ទាំងនេះ" : "Close Window"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL 4: Membership Success Dialog --- */}
      {isMemberSuccessOpen && lastSubmissionResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-md bg-[#11141b] rounded-3xl border border-amber-500/20 shadow-2xl p-6 sm:p-8 text-center space-y-5">
            
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-[#d4af37]">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">{lang === "kh" ? "ទទួលបានការចុះឈ្មោះសមាជិកជោគជ័យ!" : "Membership Query Dispatched!"}</h3>
              <p className="text-xs text-gray-405 leading-relaxed">
                {lang === "kh" 
                  ? `អរគុណសម្រាប់ការបំពេញសំណើចុះឈ្មោះក្រោមតំណាង ${ownerName}។ ព័ត៌មានរបស់អ្នកត្រូវបានចងក្រង និងផ្ញើទៅកាន់ប្រព័ន្ធតេឡេក្រាមប្រចាំការរួចរាល់ហើយ។` 
                  : `Thank you for listing under representative group ${ownerName}. Your application has been logged and dispatched.`}
              </p>
            </div>

            <div className="bg-gray-950 p-4 rounded-xl text-left border border-gray-900 font-mono text-xs text-gray-400 space-y-1">
              <p className="text-[10px] text-gray-500 pb-1 border-b border-gray-900 mb-1 font-bold uppercase">logged details</p>
              <p>👤 <b>សមាជិក:</b> {memberForm.fullName || "Teng Seangy's Guest"}</p>
              <p>📞 <b>លេខទាក់ទង:</b> {memberForm.phoneOrTelegram}</p>
              <p>📍 <b>ខេត្ត-ក្រុង:</b> {memberForm.location}</p>
            </div>

            <div className="pt-2">
              {/* Manual Direct message deep-link if owner doesn't setup bot */}
              <a
                href={`https://t.me/share/url?url=https://volten-cambodia.com&text=${encodeURIComponent(lastSubmissionResult.ownerMessage)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-[#d4af37] py-3 text-xs font-extrabold text-gray-950 hover:bg-amber-400 flex items-center justify-center gap-1.5 shadow"
              >
                <MessageSquare className="w-4 h-4 text-gray-950" />
                <span>{lang === "kh" ? "ទំនាក់ទំនងផ្ទាល់ទៅកាន់តេឡេក្រាមដើម្បីពន្យល់" : "Direct Message to representative on Telegram"}</span>
              </a>

              <button
                onClick={() => setIsMemberSuccessOpen(false)}
                className="w-full mt-2 rounded-xl bg-gray-900 border border-gray-800 py-2 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
              >
                {lang === "kh" ? "យល់ព្រម" : "Okay, Got it"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL 5: Bot configuration Settings Drawer Drawer --- */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-gray-950/80 backdrop-blur-sm p-0">
          <div className="w-full max-w-xl bg-[#11141b] h-full border-l border-gray-800 shadow-2xl flex flex-col relative">
            
            {/* Drawer Close */}
            <button 
              onClick={() => setIsSettingsOpen(false)}
              className="absolute top-4 left-4 z-10 p-2 rounded-full bg-gray-900/90 text-gray-400 hover:text-white border border-gray-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Scrollable Setup guidelines and Forms */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 pt-16">
              
              <div className="flex items-center gap-3 pb-4 border-b border-gray-800">
                <Settings className="w-6 h-6 text-[#d4af37]" />
                <div>
                  <h3 className="text-lg font-bold text-white">{lang === "kh" ? "ការកំណត់ប្រព័ន្ធស្វ័យប្រវត្តិ" : "Telegram Core Settings"}</h3>
                  <p className="text-xs text-gray-400">{lang === "kh" ? "តភ្ជាប់ និងសាកល្បង Telegram Bot ផ្ទាល់ខ្លួនរបស់លោកអ្នក" : "Integrate real-time Telegram alerts backend in 2 minutes"}</p>
                </div>
              </div>

              {/* Steps Instructions how to set up Telegram Bot */}
              <div className="bg-gray-950 p-4 rounded-2xl border border-gray-900 space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider text-[#d4af37]">
                  <HelpCircle className="w-4 h-4 text-amber-400" />
                  <span>{lang === "kh" ? "របៀបបង្កើត Telegram Bot ក្នុងរយៈពេល ២នាទី" : "How to Retrieve Bot Secrets"}</span>
                </h4>
                <ol className="list-decimal list-inside text-[11px] text-gray-400 space-y-2 leading-relaxed">
                  <li>
                    {lang === "kh" ? "ស្វែងរកនិងចុច " : "Search and start conversations with "}
                    <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="text-[#d4af37] font-semibold tracking-wide">@BotFather</a>
                    {lang === "kh" ? " លើតេឡេក្រាម រួចផ្ញើ " : " on Telegram, send "} `/newbot` {lang === "kh" ? " លោកអ្នកនឹងទទួលបាន " : " to obtain your "} <b>Bot Token</b> (e.g. <span className="font-mono text-[10px] text-gray-500">123456:ABC-DEF...</span>)
                  </li>
                  <li>
                    {lang === "kh" ? "ស្វែងរកនិងចុច " : "Search and start conversation with "}
                    <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="text-[#d4af37] font-semibold tracking-wide">@userinfobot</a>
                    {lang === "kh" ? " រួចចុច start ដើម្បីយក " : " to instantly get your unique numeric "} <b>Chat ID</b> (e.g. <span className="font-mono text-[10px] text-gray-500">987654321</span>)
                  </li>
                  <li>
                    {lang === "kh" ? "<b>សំខាន់បំផុត:</b> ចុចចុច Start បើកដំណើរការគ្រុប ឬ Bot របស់គ្រួសារលោកអ្នក រួចបំពេញព័ត៌មានខាងក្រោម!" : "<b>Critical:</b> Make sure to click Start in your bot first, compile your details below and hit Save."}
                  </li>
                </ol>
              </div>

              {/* Config Form Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">
                    {lang === "kh" ? "ឈ្មោះអ្នកតំណាង / ម្ចាស់ហាង (Store Owner Name)" : "Store Representative Group Name"}
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Teng Seangy"
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">{lang === "kh" ? "ឈ្មោះនេះនឹងត្រូវបង្ហាញនៅលើសេចក្តីប្រកាសសមាជិកថ្មី" : "Name listed under the sponsor brand registration board."}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">
                    Telegram Bot Token
                  </label>
                  <input
                    type="password"
                    value={telegramConfig.botToken}
                    onChange={(e) => setTelegramConfig(prev => ({ ...prev, botToken: e.target.value }))}
                    placeholder="e.g. 123456789:AAE-ABC-XYZ..."
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white lg:font-mono focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">
                    Telegram Chat ID
                  </label>
                  <input
                    type="text"
                    value={telegramConfig.chatId}
                    onChange={(e) => setTelegramConfig(prev => ({ ...prev, chatId: e.target.value }))}
                    placeholder="e.g. 987654321"
                    className="w-full rounded-lg border border-gray-800 bg-gray-900/60 py-2.5 px-3 text-xs text-white lg:font-mono focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                {/* Send Test Button */}
                <div className="flex gap-2 items-center pt-2">
                  <button
                    type="button"
                    onClick={handleTestTelegram}
                    disabled={testStatus.status === "sending"}
                    className="cursor-pointer rounded-xl bg-gray-900 border border-gray-800 hover:border-[#d4af37] text-gray-300 py-2 px-4 text-xs font-semibold flex items-center gap-1.5"
                  >
                    {testStatus.status === "sending" ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5 text-[#d4af37]" />
                    )}
                    <span>{lang === "kh" ? "ផ្ញើសារតេស្តប្រព័ន្ធ" : "Send Test Message"}</span>
                  </button>

                  {testStatus.status === "success" && (
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {lang === "kh" ? "សារតេស្តផ្ញើជោគជ័យ!" : "Test message sent!"}
                    </span>
                  )}

                  {testStatus.status === "error" && (
                    <span className="text-[10px] text-red-400 font-bold max-w-xs truncate">
                      ❌ {testStatus.error}
                    </span>
                  )}
                </div>
              </div>

              {/* Live Webhook Monitoring Logs from Express Backend */}
              <div className="pt-6 border-t border-gray-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase text-amber-500">
                    <FileText className="w-4 h-4 text-amber-500" />
                    <span>{lang === "kh" ? "ប្រវត្តិនៃការបញ្ជូនទិន្នន័យ (Webhook Logs)" : "Automation Activity logs"}</span>
                  </h4>
                  {serverLogs.length > 0 && (
                    <button
                      onClick={handleClearLogs}
                      className="text-[10px] text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{lang === "kh" ? "លុបប្រវត្តិ" : "Clear All"}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {serverLogs.length === 0 ? (
                    <p className="text-[11px] text-gray-500 italic text-center py-4 bg-gray-950 rounded-xl">
                      {lang === "kh" ? "មិនទាន់មានប្រវត្តិបញ្ជាទិញក្នុងជំនួបការងារនេះទេ" : "No automation webhook dispatches logged yet."}
                    </p>
                  ) : (
                    serverLogs.map((log) => (
                      <div key={log.id} className="p-3 bg-gray-950 rounded-xl border border-gray-900 text-[11px] space-y-1">
                        <div className="flex justify-between items-center text-[9px] text-gray-500">
                          <span>{log.timestamp}</span>
                          <span className={`px-1.5 py-0.5 rounded uppercase font-bold text-[8px] ${
                            log.status === "success" ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"
                          }`}>
                            {log.status}
                          </span>
                        </div>
                        <p className="text-gray-300 font-semibold">
                          💡 Type: <span className="text-[#d4af37]">{log.type.toUpperCase()}</span> | LogID: {log.id}
                        </p>
                        <p className="text-gray-400 whitespace-pre-wrap leading-normal font-mono text-[9px] bg-[#0c0e12] p-2 rounded-md">
                          {log.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Sticky Actions Settings Drawer Footer */}
            <div className="p-4 bg-gray-950 border-t border-gray-900 flex justify-end gap-3.5">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="rounded-xl border border-gray-900 px-5 py-2.5 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
              >
                {lang === "kh" ? "បិទ" : "Close"}
              </button>
              <button
                onClick={() => {
                  saveTelegramConfig(telegramConfig.botToken, telegramConfig.chatId, telegramConfig.botToken !== "", ownerName);
                  setIsSettingsOpen(false);
                  alert(lang === "kh" ? "បានរក្សាទុកការកំណត់ដោយជោគជ័យ!" : "Configurations saved successfully!");
                }}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-[#d4af37] px-6 py-2.5 text-xs font-extrabold text-gray-950 hover:bg-amber-400 flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4 text-gray-950" />
                <span>{lang === "kh" ? "រក្សាទុកការកំណត់" : "Save Configurations"}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Footer Branding Showcase */}
      <footer className="border-t border-gray-900 bg-gray-950 py-12 px-4 text-center mt-20">
        <div className="max-w-7xl mx-auto space-y-4">
          <h2 className="text-[#d4af37] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>VOLTEN CAMBODIA</span>
          </h2>
          <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
            {lang === "kh" 
              ? `រក្សាសិទ្ធិគ្រប់យ៉ាងដោយតំណាងចាត់ចែងចែកចាយផ្លូវការ ${ownerName}។ ឱសថ និងអាហារបំប៉នវ៉ុលថេនម៉ាឡេស៊ី នាំមកនូវរបៀបរស់នៅប្រកបដោយសេចក្តីសុខ និងថាមពលមាំមួនជានិច្ច។` 
              : `All copyrights reserved by official distribution head ${ownerName}. Volten Malaysia premium dietary supplements bringing high-grade wellness to Cambodian families.`}
          </p>
          <div className="text-[10px] text-gray-600 font-mono">
            {lang === "kh" ? "បច្ចេកវិទ្យាតម្រូវតាមការចង់បាន ស្វ័យប្រវត្តិតេឡេក្រាមជំនាន់ក្រោយ" : "Custom crafted e-commerce platform with automated Webhook triggers"}
          </div>
        </div>
      </footer>
    </div>
  );
}
