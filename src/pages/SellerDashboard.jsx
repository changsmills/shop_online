
import React from 'react';
import { useNavigate } from 'react-router-dom';

import {
  BadgeCheck,
  Building2,
  FileText,
  MapPin,
  Images,
  LockKeyhole,
  Package,
  TrendingUp,
  Store,
  ShoppingCart,
  Lightbulb,
  BarChart3,
  Users,
  ShieldCheck,
  MessageCircle,
  Play
} from 'lucide-react';

const SellerDashboard = () => {
  const navigate = useNavigate();

  const handleStartSelling = () => {
    navigate('/create-store');
  };

  // Reusable professional icon card
  const TrustCard = ({ icon: Icon, title, desc }) => (
    <div className="group text-center p-5 sm:p-6 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-[#FF6600]/40 hover:shadow-lg transition-all duration-300">

      <div className="w-12 h-12 mx-auto flex items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#FF6600] group-hover:bg-[#FF6600] group-hover:text-white transition-colors duration-300">
        <Icon size={25} strokeWidth={1.8} />
      </div>

      <h4 className="text-sm sm:text-[15px] font-bold mt-3 mb-1 text-gray-900 dark:text-white">
        {title}
      </h4>

      <p className="text-xs sm:text-[13px] text-gray-500 dark:text-slate-400 leading-relaxed">
        {desc}
      </p>
    </div>
  );

  // Reusable growth feature card
  const GrowthCard = ({ icon: Icon, title, desc }) => (
    <div className="group p-4 sm:p-5 rounded-xl border border-gray-100 dark:border-slate-700 hover:border-orange-200 dark:hover:border-orange-900 hover:shadow-md transition-all duration-300">

      <div className="w-11 h-11 flex items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#FF6600] group-hover:bg-[#FF6600] group-hover:text-white transition-colors duration-300">
        <Icon size={23} strokeWidth={1.8} />
      </div>

      <h4 className="text-sm sm:text-base font-bold mt-3 mb-1 text-gray-900 dark:text-white">
        {title}
      </h4>

      <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 leading-relaxed">
        {desc}
      </p>
    </div>
  );

  return (
    <div className="font-sans dark:bg-slate-900">

      {/* ==========================================
          1. HERO SECTION (VIDEO)
         ========================================== */}

      <section className="relative w-full min-h-[500px] sm:min-h-[550px] md:min-h-[650px] flex items-center justify-center flex-col text-white overflow-hidden bg-black">

        {/* Video Background */}
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover z-0"
        >
          <source
            src="/videos/seller-hero.mp4"
            type="video/mp4"
          />
        </video>

        {/* Video Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/40 z-[1]" />

        {/* Content */}
        <div className="relative z-[2] text-center px-4 sm:px-5 py-16 max-w-full">

          <h2 className="text-base sm:text-lg md:text-xl font-semibold mb-3 sm:mb-4">
            Sell on Skyfall.co.tz
          </h2>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-bold mb-6 sm:mb-8 leading-tight max-w-[800px] mx-auto">
            Scale up your business and go
            <br className="hidden sm:block" />
            global with one membership
          </h1>

          {/* Watch Video */}
          <div className="flex items-center justify-center gap-3 mb-8 sm:mb-9 cursor-pointer group">

            <div className="bg-white text-gray-900 rounded-full w-9 h-9 flex items-center justify-center transition-transform group-hover:scale-110">
              <Play size={15} fill="currentColor" />
            </div>

            <span className="text-white text-xs sm:text-sm font-semibold">
              Watch 2-min video
            </span>
          </div>

          {/* CTA Button */}
          <button
            onClick={handleStartSelling}
            className="bg-[#1677ff] hover:bg-[#0958d9] text-white px-8 sm:px-10 md:px-12 py-3 sm:py-3.5 rounded-lg font-bold text-sm sm:text-base cursor-pointer transition-all duration-300 hover:shadow-lg"
          >
            Start selling now
          </button>

        </div>
      </section>


      {/* ==========================================
          2. VERIFICATION & TRUST SECTION
         ========================================== */}

      <section className="px-4 sm:px-5 py-10 sm:py-12 bg-white dark:bg-slate-900">

        <div className="max-w-[1100px] mx-auto">

          {/* Header */}
          <div className="text-center mb-6 sm:mb-8">

            <span className="inline-flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 text-[#FF6600] px-4 py-1.5 rounded-full text-xs font-bold border border-orange-100 dark:border-orange-900">

              <BadgeCheck size={15} strokeWidth={2.2} />

              Verified by Skyfall

            </span>

            <h2 className="text-2xl sm:text-[28px] font-bold mt-4 mb-2 text-gray-900 dark:text-white">
              We verify every company and store
            </h2>

            <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400 max-w-[700px] mx-auto">
              To ensure trust, we require all sellers to provide legal business documents before listing.
            </p>

          </div>


          {/* Trust Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 sm:gap-5 md:gap-6 mt-7">

            <TrustCard
              icon={Building2}
              title="Business License"
              desc="Valid BRELA or Government Certificate"
            />

            <TrustCard
              icon={FileText}
              title="TIN / Tax ID"
              desc="Tax Identification Number for formal trading"
            />

            <TrustCard
              icon={MapPin}
              title="Physical Location"
              desc="Store/Office verification via Google Maps"
            />

            <TrustCard
              icon={Images}
              title="Store & Product Photos"
              desc="Real images of your inventory and office"
            />

          </div>


          {/* Bottom Trust Note */}
          <div className="text-center mt-7 sm:mt-8 bg-orange-50 dark:bg-[#2d1a0f] p-4 sm:p-5 rounded-xl border border-orange-100 dark:border-orange-900/50">

            <p className="m-0 text-sm sm:text-[15px] text-gray-800 dark:text-slate-200 leading-relaxed">

              <strong className="text-[#FF6600] inline-flex items-center gap-1.5">
                <LockKeyhole size={15} />
                Only verified sellers
              </strong>

              {' '}get the "Trusted" badge on their profile, increasing sales by an average of{' '}

              <strong>2.5x</strong>.

            </p>

          </div>

        </div>

      </section>


      {/* ==========================================
          3. THREE EASY STEPS SECTION (VIDEO)
         ========================================== */}

      <section className="relative isolate overflow-hidden px-4 sm:px-5 py-14 sm:py-16 md:py-[75px] text-center text-white">

        {/* Video Background */}
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover z-[-2]"
        >
          <source
            src="/videos/chacha.mp4"
            type="video/mp4"
          />
        </video>

        {/* Lighter Video Overlay */}
        <div className="absolute inset-0 bg-black/35 z-[-1]" />

        {/* Section Content */}
        <div className="relative z-[1] max-w-[1100px] mx-auto">

          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-[36px] font-bold mb-10 sm:mb-12 md:mb-[65px] max-w-[900px] mx-auto leading-tight drop-shadow-md">

            Start your borderless business in 3 easy steps:

          </h2>


          {/* Steps Container */}
          <div className="relative flex flex-col md:flex-row justify-center gap-9 md:gap-16 max-w-[1000px] mx-auto">

            {/* Connecting Line */}
            <div className="hidden md:block absolute top-[24px] left-[15%] right-[15%] h-[2px] bg-white/50 z-0" />


            {[
              {
                num: 1,
                title: 'Leave your information',
                sub: 'for us to contact you'
              },
              {
                num: 2,
                title: 'Select a plan and pay',
                sub: ''
              },
              {
                num: 3,
                title: 'Verify your business',
                sub: ''
              }
            ].map((step) => (

              <div
                key={step.num}
                className="flex flex-col items-center flex-1 relative z-[1]"
              >

                {/* Step Number */}
                <div className="w-12 h-12 rounded-full bg-[#729aff] border-2 border-white/30 flex items-center justify-center font-bold text-xl sm:text-[22px] text-white shadow-lg">

                  {step.num}

                </div>

                <div className="mt-4 sm:mt-5 text-base sm:text-lg font-bold drop-shadow-md">

                  {step.title}

                </div>

                {step.sub && (

                  <div className="text-xs sm:text-[15px] text-white/90 mt-1 drop-shadow-md">

                    {step.sub}

                  </div>

                )}

              </div>

            ))}

          </div>


          {/* CTA Button */}
          <button
            onClick={handleStartSelling}
            className="mt-10 sm:mt-12 md:mt-[55px] bg-[#1677ff] hover:bg-[#0958d9] text-white px-8 sm:px-10 md:px-12 py-3.5 rounded-lg font-bold text-sm sm:text-base cursor-pointer transition-all duration-300 hover:shadow-xl"
          >
            Start selling now
          </button>

        </div>

      </section>


      {/* ==========================================
          4. INFO SECTION
         ========================================== */}

      <section className="bg-gray-50 dark:bg-slate-900 px-4 sm:px-5 py-12 sm:py-16 md:py-[80px]">

        <div className="max-w-[1200px] mx-auto">


          {/* Header */}
          <div className="text-center mb-9 sm:mb-12 md:mb-[50px]">

            <h2 className="text-xl sm:text-2xl md:text-[32px] font-bold text-gray-900 dark:text-white">

              Who is Skyfall for?

            </h2>

            <p className="text-sm sm:text-base md:text-lg text-gray-500 dark:text-slate-400 max-w-[700px] mx-auto mt-2.5">

              Built for serious businesses looking to expand their reach to thousands of everyday buyers and small shops.

            </p>

          </div>


          {/* Two Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6 md:gap-8">


            {/* Card 1: Wholesalers */}
            <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 md:p-8 rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 border border-gray-200 dark:border-slate-700">

              <span className="inline-flex items-center gap-2 bg-orange-50 dark:bg-orange-950/40 text-[#FF6600] px-3 py-1.5 rounded-full text-xs font-bold mb-3">

                <Package size={15} />

                Wholesale & Bulk

              </span>

              <h3 className="text-lg sm:text-xl md:text-[22px] font-bold my-2.5 text-gray-900 dark:text-white">

                Wholesalers & Manufacturers

              </h3>

              <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400 leading-relaxed">

                If you have <strong className="text-gray-800 dark:text-white">stock of 50+ units</strong> in your category, Skyfall connects you directly to hundreds of retailers and bulk buyers.

              </p>


              <div className="bg-orange-50 dark:bg-[#2d1a0f] p-4 rounded-xl border-l-4 border-l-[#FF6600] mt-4">

                <strong className="text-[#FF6600] text-sm inline-flex items-center gap-1.5">

                  <TrendingUp size={16} />

                  Proven Strategy:

                </strong>

                <p className="text-xs sm:text-sm mt-2 mb-0 text-gray-700 dark:text-slate-300 leading-relaxed">

                  Top wholesalers generate <strong>4x more leads</strong> by listing full inventory and offering discounts.

                </p>

              </div>

            </div>


            {/* Card 2: Retailers */}
            <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 md:p-8 rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 border border-gray-200 dark:border-slate-700">

              <span className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-950/40 text-[#1677ff] px-3 py-1.5 rounded-full text-xs font-bold mb-3">

                <Store size={15} />

                Retail & Local Shops

              </span>

              <h3 className="text-lg sm:text-xl md:text-[22px] font-bold my-2.5 text-gray-900 dark:text-white">

                Retailers & Small Store Owners

              </h3>

              <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400 leading-relaxed">

                We help <strong className="text-gray-800 dark:text-white">local shops and small retailers</strong> reach everyday customers, universities, and hotels looking for single or bulk purchases.

              </p>


              <div className="bg-blue-50 dark:bg-[#0f1a2d] p-4 rounded-xl border-l-4 border-l-[#1677ff] mt-4">

                <strong className="text-[#1677ff] text-sm inline-flex items-center gap-1.5">

                  <ShoppingCart size={16} />

                  How it works:

                </strong>

                <p className="text-xs sm:text-sm mt-2 mb-0 text-gray-700 dark:text-slate-300 leading-relaxed">

                  Retailers list products and instantly get access to thousands of local everyday buyers.

                </p>

              </div>

            </div>

          </div>


          {/* Grow Section */}
          <div className="mt-10 sm:mt-12 md:mt-[60px] bg-white dark:bg-slate-800 p-5 sm:p-8 md:p-10 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm">

            <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-5 flex items-center gap-2.5 text-gray-900 dark:text-white">

              <span className="w-10 h-10 flex items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#FF6600]">

                <Lightbulb size={23} />

              </span>

              How we help you grow

            </h3>


            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4 sm:gap-5">

              <GrowthCard
                icon={BarChart3}
                title="Data-Driven Insights"
                desc="We show you trending products so you stock exactly what buyers want."
              />

              <GrowthCard
                icon={Users}
                title="Connect with Buyers"
                desc="From a student buying 1 item to a business buying 100."
              />

              <GrowthCard
                icon={ShieldCheck}
                title="Verified Trust"
                desc="We verify licenses so buyers trust you instantly, leading to faster sales."
              />

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          5. FLOATING CHAT WIDGET
         ========================================== */}

      <button
        type="button"
        aria-label="Contact Skyfall on WhatsApp"
        onClick={() => window.open('https://wa.me/255754394845', '_blank', 'noopener,noreferrer')}

        className="fixed bottom-6 sm:bottom-[30px] right-4 sm:right-[30px] w-12 h-12 sm:w-[50px] sm:h-[50px] bg-[#0066ff] hover:bg-[#0052cc] text-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)] cursor-pointer z-[999] transition-all duration-300 hover:scale-105"
      >

        <MessageCircle size={24} strokeWidth={2} />

      </button>

    </div>
  );
};

export default SellerDashboard;
