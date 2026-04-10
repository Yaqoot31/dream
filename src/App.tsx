import { useEffect, useState, useRef } from 'react';
import { 
  Home, Building2, Car, Shield, Tent, Laptop, 
  Search, MessageCircle, Calendar, Key, CheckCircle, 
  Star, Users, MapPin, Phone, Mail, ChevronRight,
  Menu, X, Wallet, Lock, FileText, Globe, TrendingUp,
  Smartphone, LayoutDashboard, UserCircle
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Navigation Component
function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#home' },
    { name: 'About', href: '#about' },
    { name: 'Categories', href: '#categories' },
    { name: 'How It Works', href: '#process' },
    { name: 'Systems', href: '#systems' },
    { name: 'Roadmap', href: '#roadmap' },
  ];

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <nav 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled 
          ? 'bg-white/95 backdrop-blur-xl shadow-lg py-3' 
          : 'bg-transparent py-5'
      }`}
    >
      <div className="section-container flex items-center justify-between">
        {/* Logo */}
        <a 
          href="#home" 
          onClick={(e) => { e.preventDefault(); scrollToSection('#home'); }}
          className="flex items-center gap-2 group"
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
               style={{ background: 'var(--rentify-teal)' }}>
            <Home className="w-5 h-5 text-white" />
          </div>
          <span className={`text-xl font-semibold transition-colors duration-300 ${
            isScrolled ? 'text-[var(--rentify-navy)]' : 'text-[var(--rentify-navy)]'
          }`} style={{ fontFamily: 'Fraunces, serif' }}>
            Rentify
          </span>
        </a>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              onClick={(e) => { e.preventDefault(); scrollToSection(link.href); }}
              className={`relative text-sm font-medium transition-colors duration-300 hover:text-[var(--rentify-teal)] ${
                isScrolled ? 'text-[var(--rentify-navy)]' : 'text-[var(--rentify-navy)]'
              }`}
            >
              {link.name}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[var(--rentify-teal)] transition-all duration-300 hover:w-full" />
            </a>
          ))}
        </div>

        {/* CTA Button */}
        <div className="hidden lg:block">
          <button className="btn-primary text-sm">
            Get Started
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button 
          className="lg:hidden p-2"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="w-6 h-6 text-[var(--rentify-navy)]" />
          ) : (
            <Menu className="w-6 h-6 text-[var(--rentify-navy)]" />
          )}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-white shadow-xl py-6 px-4 animate-slide-up">
          <div className="flex flex-col gap-4">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => { e.preventDefault(); scrollToSection(link.href); }}
                className="text-[var(--rentify-navy)] font-medium py-2 hover:text-[var(--rentify-teal)] transition-colors"
              >
                {link.name}
              </a>
            ))}
            <button className="btn-primary mt-4">Get Started</button>
          </div>
        </div>
      )}
    </nav>
  );
}

// Hero Section
function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden pt-20"
             style={{ background: 'linear-gradient(135deg, var(--rentify-light-teal) 0%, #ffffff 50%, var(--rentify-light-teal) 100%)' }}>
      {/* Animated Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 rounded-full opacity-30 animate-orbit"
             style={{ background: 'radial-gradient(circle, rgba(28, 166, 172, 0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full opacity-20 animate-float-slow"
             style={{ background: 'radial-gradient(circle, rgba(10, 26, 50, 0.3) 0%, transparent 70%)', filter: 'blur(50px)', animationDelay: '-2s' }} />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 rounded-full opacity-25 animate-float"
             style={{ background: 'radial-gradient(circle, rgba(28, 166, 172, 0.3) 0%, transparent 70%)', filter: 'blur(40px)', animationDelay: '-4s' }} />
      </div>

      <div className="section-container relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Content */}
          <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'}`}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6"
                 style={{ background: 'rgba(28, 166, 172, 0.1)' }}>
              <span className="w-2 h-2 rounded-full bg-[var(--rentify-teal)] animate-pulse" />
              <span className="text-sm font-medium text-[var(--rentify-teal)]">Pakistan-First, International-Ready</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-medium text-[var(--rentify-navy)] mb-6 leading-tight"
                style={{ fontFamily: 'Fraunces, serif' }}>
              Everything You Need,{' '}
              <span className="gradient-text">Without Owning It</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-[var(--rentify-gray)] mb-8 max-w-xl leading-relaxed">
              Rentify is a fully digital, broker-free Smart Rental Ecosystem. 
              Connect directly with owners, save 15-30% on rentals, and access 
              verified listings across Pakistan and beyond.
            </p>
            
            <div className="flex flex-wrap gap-4">
              <button className="btn-primary text-base px-8 py-4">
                Explore Listings
                <ChevronRight className="w-5 h-5 ml-2" />
              </button>
              <button className="btn-secondary text-base px-8 py-4">
                Learn More
              </button>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8 mt-12 pt-8 border-t border-[var(--rentify-border)]">
              {[
                { value: '240M+', label: 'Population Target' },
                { value: '6+', label: 'Service Categories' },
                { value: '5+', label: 'Currencies' },
              ].map((stat, index) => (
                <div key={index} className="text-center sm:text-left">
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--rentify-teal)]" style={{ fontFamily: 'Fraunces, serif' }}>
                    {stat.value}
                  </div>
                  <div className="text-sm text-[var(--rentify-gray)]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Image */}
          <div className={`relative transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'}`}>
            <div className="relative">
              {/* Glow Effect */}
              <div className="absolute inset-0 rounded-3xl opacity-40"
                   style={{ background: 'radial-gradient(circle at center, rgba(28, 166, 172, 0.3) 0%, transparent 70%)', filter: 'blur(40px)' }} />
              
              <img 
                src="/hero-person.jpg" 
                alt="Rentify - Smart Rental Ecosystem"
                className="relative z-10 w-full max-w-lg mx-auto rounded-3xl shadow-2xl hover:scale-[1.02] transition-transform duration-500"
              />
              
              {/* Floating Badge */}
              <div className="absolute -bottom-4 -left-4 sm:bottom-8 sm:-left-8 z-20 glass-card p-4 animate-float">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center"
                       style={{ background: 'var(--rentify-teal)' }}>
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-[var(--rentify-navy)]">Verified</div>
                    <div className="text-sm text-[var(--rentify-gray)]">6-Layer Security</div>
                  </div>
                </div>
              </div>

              {/* Trust Score Badge */}
              <div className="absolute -top-4 -right-4 sm:top-8 sm:-right-8 z-20 glass-card p-4 animate-float-slow">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center"
                       style={{ background: 'var(--rentify-gold)' }}>
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-[var(--rentify-navy)]">Trust Score</div>
                    <div className="text-sm text-[var(--rentify-gray)]">98/100</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// About Section
function AboutSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const stats = [
    { value: '10K+', label: 'Verified Listings' },
    { value: '50+', label: 'Cities Covered' },
    { value: '98%', label: 'Happy Renters' },
    { value: '4.8', label: 'App Rating' },
  ];

  return (
    <section id="about" ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden">
      <div className="section-container">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Image */}
          <div className={`relative transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'}`}>
            <div className="relative">
              <img 
                src="/about-person.jpg" 
                alt="About Rentify"
                className="w-full max-w-md mx-auto lg:mx-0 rounded-3xl shadow-xl hover:scale-[1.02] transition-transform duration-500"
                style={{ transform: 'rotate(-2deg)' }}
              />
              
              {/* Decorative Elements */}
              <div className="absolute -z-10 -bottom-6 -right-6 w-full h-full rounded-3xl border-2 border-[var(--rentify-teal)]" />
            </div>
          </div>

          {/* Content */}
          <div className={`transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'}`}>
            <div className="section-label">About Rentify</div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-6"
                style={{ fontFamily: 'Fraunces, serif' }}>
              Redefining the Rental Experience
            </h2>
            <p className="text-lg text-[var(--rentify-gray)] mb-6 leading-relaxed">
              We believe finding a home should be as exciting as living in one. Our platform 
              combines cutting-edge technology with human-centered design to eliminate the 
              friction from every step of your rental journey.
            </p>
            <p className="text-lg text-[var(--rentify-gray)] mb-8 leading-relaxed">
              Rentify operates as four tightly integrated systems: an Admin Portal for governance, 
              a Customer Portal for discovery, a Client Portal for asset owners, and native Mobile 
              Apps for on-the-go access across iOS and Android.
            </p>

            {/* Features List */}
            <div className="space-y-4 mb-10">
              {[
                'Broker-free marketplace with 15-30% cost savings',
                'Six-layer identity verification system',
                'In-app wallet with escrow-style deposit protection',
                'Multi-currency support (PKR, USD, EUR, GBP, AED, SAR)',
              ].map((feature, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-[var(--rentify-teal)] mt-0.5 flex-shrink-0" />
                  <span className="text-[var(--rentify-navy)]">{feature}</span>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {stats.map((stat, index) => (
                <div key={index} className="text-center p-4 rounded-xl hover:bg-[var(--rentify-light-teal)] transition-colors duration-300">
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--rentify-teal)] mb-1"
                       style={{ fontFamily: 'Fraunces, serif' }}>
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm text-[var(--rentify-gray)]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Categories Section
function CategoriesSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<typeof categories[0] | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const categories = [
    {
      icon: Building2,
      title: 'Housing',
      description: 'Student hostels, budget rooms, family homes, and room bookings - all without broker fees.',
      image: '/category-housing.jpg',
      features: ['Short & Long-term rentals', 'Verified listings', 'No broker fees'],
    },
    {
      icon: Home,
      title: 'Hotels & Stays',
      description: 'Table bookings, hotel stays, event spaces, and executive hotels with direct booking.',
      image: '/category-hotels.jpg',
      features: ['Direct booking', 'No agency markup', 'Event venues'],
    },
    {
      icon: Car,
      title: 'Transport',
      description: 'Economy rides, luxury cars, bikes, cycles, and chauffeur services for all budgets.',
      image: '/category-transport.jpg',
      features: ['Flexible rentals', 'On-demand service', 'All budgets'],
    },
    {
      icon: Shield,
      title: 'VIP Services',
      description: 'Event security, professional chauffeurs, and executive concierge services.',
      image: '/category-vip.jpg',
      features: ['Vetted professionals', 'Trust guaranteed', 'Premium service'],
    },
    {
      icon: Tent,
      title: 'Outdoor Gear',
      description: 'Camping equipment, tents, sleeping bags, hiking gear, and adventure sports equipment.',
      image: '/category-outdoor.jpg',
      features: ['Rent rare gear', 'Instead of buying', 'Adventure ready'],
    },
    {
      icon: Laptop,
      title: 'Electronics',
      description: 'Phones, cameras, laptops, gaming setups with Try Before You Buy program.',
      image: '/category-electronics.jpg',
      features: ['Try Before You Buy', 'Premium tech access', 'No large purchase'],
    },
  ];

  return (
    <section id="categories" ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden"
             style={{ background: 'var(--rentify-light-gray)' }}>
      {/* Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-0 w-96 h-96 rounded-full opacity-20"
             style={{ background: 'radial-gradient(circle, rgba(28, 166, 172, 0.3) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-1/4 right-0 w-80 h-80 rounded-full opacity-15"
             style={{ background: 'radial-gradient(circle, rgba(10, 26, 50, 0.2) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      </div>

      <div className="section-container relative z-10">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label">Our Services</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Browse by Category
          </h2>
          <p className="text-lg text-[var(--rentify-gray)]">
            Find exactly what you're looking for across our six primary service categories
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((category, index) => (
            <div
              key={index}
              className={`group relative bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer card-3d ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
              }`}
              style={{ 
                transitionDelay: `${index * 100}ms`,
                transform: index === 1 || index === 4 ? 'translateY(-20px)' : undefined 
              }}
              onClick={() => setSelectedCategory(category)}
            >
              {/* Image */}
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={category.image} 
                  alt={category.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                
                {/* Icon */}
                <div className="absolute bottom-4 left-4 w-14 h-14 rounded-xl flex items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6"
                     style={{ background: 'var(--rentify-teal)' }}>
                  <category.icon className="w-7 h-7 text-white" />
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-semibold text-[var(--rentify-navy)] mb-2 group-hover:text-[var(--rentify-teal)] transition-colors"
                    style={{ fontFamily: 'Fraunces, serif' }}>
                  {category.title}
                </h3>
                <p className="text-[var(--rentify-gray)] text-sm mb-4 line-clamp-2">
                  {category.description}
                </p>
                <div className="flex items-center text-[var(--rentify-teal)] text-sm font-medium">
                  Explore
                  <ChevronRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Detail Dialog */}
      <Dialog open={!!selectedCategory} onOpenChange={() => setSelectedCategory(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedCategory && (
                <>
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                       style={{ background: 'var(--rentify-teal)' }}>
                    <selectedCategory.icon className="w-5 h-5 text-white" />
                  </div>
                  <span style={{ fontFamily: 'Fraunces, serif' }}>{selectedCategory.title}</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-base pt-4">
              {selectedCategory?.description}
            </DialogDescription>
          </DialogHeader>
          {selectedCategory && (
            <div className="mt-4">
              <img 
                src={selectedCategory.image} 
                alt={selectedCategory.title}
                className="w-full h-48 object-cover rounded-xl mb-4"
              />
              <div className="space-y-2">
                <h4 className="font-semibold text-[var(--rentify-navy)]">Key Features:</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCategory.features.map((feature, idx) => (
                    <span key={idx} className="px-3 py-1 rounded-full text-sm"
                          style={{ background: 'var(--rentify-light-teal)', color: 'var(--rentify-teal)' }}>
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
              <Button className="w-full mt-6 btn-primary">
                Browse {selectedCategory.title}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

// Process Section
function ProcessSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const steps = [
    {
      icon: Search,
      number: '01',
      title: 'Search',
      description: 'Browse thousands of verified listings with smart filters and AI-powered recommendations.',
    },
    {
      icon: MessageCircle,
      number: '02',
      title: 'Connect',
      description: 'Message property owners directly through our secure in-app chat platform.',
    },
    {
      icon: Calendar,
      number: '03',
      title: 'Visit',
      description: 'Schedule viewings at your convenience with one-click booking system.',
    },
    {
      icon: Key,
      number: '04',
      title: 'Move In',
      description: 'Complete paperwork digitally through our secure platform and get your keys.',
    },
  ];

  return (
    <section id="process" ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden">
      <div className="section-container">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label">How It Works</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Your Journey to the Perfect Rental
          </h2>
          <p className="text-lg text-[var(--rentify-gray)]">
            Four simple steps to find, connect, and move into your dream space
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connection Line - Desktop */}
          <div className="hidden lg:block absolute top-24 left-0 right-0 h-0.5"
               style={{ background: 'var(--rentify-border)' }}>
            <div className={`h-full bg-[var(--rentify-teal)] transition-all duration-1000 ${isVisible ? 'w-full' : 'w-0'}`} 
                 style={{ transitionDelay: '500ms' }} />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`relative text-center transition-all duration-700 ${
                  isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
                }`}
                style={{ transitionDelay: `${index * 150}ms` }}
              >
                {/* Step Number & Icon */}
                <div className="relative inline-flex items-center justify-center mb-6">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center relative z-10 animate-pulse-glow"
                       style={{ background: 'var(--rentify-teal)' }}>
                    <step.icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                       style={{ background: 'var(--rentify-gold)' }}>
                    {step.number}
                  </div>
                </div>

                {/* Content */}
                <h3 className="text-xl font-semibold text-[var(--rentify-navy)] mb-3"
                    style={{ fontFamily: 'Fraunces, serif' }}>
                  {step.title}
                </h3>
                <p className="text-[var(--rentify-gray)] text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Try Before You Buy Feature */}
        <div className={`mt-20 glass-card p-8 lg:p-12 transition-all duration-1000 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4"
                   style={{ background: 'rgba(201, 162, 39, 0.1)' }}>
                <Star className="w-4 h-4 text-[var(--rentify-gold)]" />
                <span className="text-sm font-medium text-[var(--rentify-gold)]">Unique Feature</span>
              </div>
              <h3 className="text-2xl lg:text-3xl font-medium text-[var(--rentify-navy)] mb-4"
                  style={{ fontFamily: 'Fraunces, serif' }}>
                Try Before You Buy Program
              </h3>
              <p className="text-[var(--rentify-gray)] mb-6">
                Rent electronics for up to 7 days before deciding to purchase. If you decide to buy, 
                the rental fee is credited toward the purchase price. This eliminates buyer&apos;s remorse 
                and increases conversion rates for electronics vendors.
              </p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-[var(--rentify-teal)]" />
                  <span className="text-sm text-[var(--rentify-navy)]">7-day trial period</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-[var(--rentify-teal)]" />
                  <span className="text-sm text-[var(--rentify-navy)]">Rental fee credited</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-[var(--rentify-teal)]" />
                  <span className="text-sm text-[var(--rentify-navy)]">No buyer&apos;s remorse</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <img 
                src="/category-electronics.jpg" 
                alt="Try Before You Buy"
                className="rounded-2xl shadow-lg w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Systems Section
function SystemsSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const systems = [
    {
      icon: LayoutDashboard,
      title: 'Admin Portal',
      description: 'Full platform control, security management, analytics dashboard, user moderation, and system configuration.',
      features: ['User Management', 'Content Moderation', 'Analytics & Reports', 'System Configuration'],
      color: 'var(--rentify-navy)',
    },
    {
      icon: UserCircle,
      title: 'Customer Portal',
      description: 'Browse categories, search with filters, view listings, instant booking, secure payments, and order tracking.',
      features: ['Smart Search', 'Instant Booking', 'Secure Payments', 'Order Tracking'],
      color: 'var(--rentify-teal)',
    },
    {
      icon: Building2,
      title: 'Client Portal',
      description: 'List assets with photos, set pricing and availability, manage inventory, track bookings, and view earnings.',
      features: ['Asset Listing', 'Inventory Management', 'Earnings Analytics', 'Booking Calendar'],
      color: 'var(--rentify-gold)',
    },
    {
      icon: Smartphone,
      title: 'Mobile Apps',
      description: 'Full feature parity with portals, GPS map integration, push notifications, in-app chat, and biometric login.',
      features: ['iOS & Android', 'GPS Integration', 'Push Notifications', 'Biometric Login'],
      color: 'var(--rentify-teal)',
    },
  ];

  return (
    <section id="systems" ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden"
             style={{ background: 'var(--rentify-navy)' }}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{ 
          backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="section-container relative z-10">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label text-white/70">Platform Architecture</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-white mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Four-System Ecosystem
          </h2>
          <p className="text-lg text-white/70">
            Rentify is a unified ecosystem of four interconnected systems sharing a single backend API, 
            database, and real-time data layer.
          </p>
        </div>

        {/* Systems Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {systems.map((system, index) => (
            <div
              key={index}
              className={`group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:bg-white/10 transition-all duration-500 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              {/* Icon */}
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110"
                   style={{ background: system.color }}>
                <system.icon className="w-7 h-7 text-white" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-white mb-3"
                  style={{ fontFamily: 'Fraunces, serif' }}>
                {system.title}
              </h3>
              <p className="text-white/60 text-sm mb-5 leading-relaxed">
                {system.description}
              </p>

              {/* Features */}
              <div className="space-y-2">
                {system.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-[var(--rentify-teal)]" />
                    <span className="text-sm text-white/80">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Tech Stack Preview */}
        <div className={`mt-16 text-center transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <p className="text-white/50 text-sm mb-4">Powered by Modern Technology Stack</p>
          <div className="flex flex-wrap justify-center gap-4">
            {['React.js', 'Node.js', 'PostgreSQL', 'Redis', 'Firebase', 'AWS', 'Swift', 'Kotlin'].map((tech, index) => (
              <span key={index} className="px-4 py-2 rounded-full text-sm bg-white/10 text-white/80">
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Trust & Safety Section
function TrustSafetySection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const verificationLevels = [
    { level: 'Level 1', name: 'Phone Number', impact: 'Base Score', icon: Phone },
    { level: 'Level 2', name: 'Email Address', impact: '+5 Points', icon: Mail },
    { level: 'Level 3', name: 'Government ID', impact: '+25 Points', icon: FileText },
    { level: 'Level 4', name: 'Profile Photo', impact: '+10 Points', icon: UserCircle },
    { level: 'Level 5', name: 'Address Confirm', impact: '+10 Points', icon: MapPin },
    { level: 'Level 6', name: 'Trust Score', impact: 'Dynamic', icon: Star },
  ];

  const protections = [
    {
      icon: Wallet,
      title: 'Wallet Escrow',
      description: 'Rental payments held in platform wallet until rental period begins.',
    },
    {
      icon: Lock,
      title: 'Deposit Protection',
      description: 'Security deposits held in escrow until item is returned in agreed condition.',
    },
    {
      icon: FileText,
      title: 'Auto Invoices',
      description: 'Every transaction generates automatic, tamper-proof PDF invoices.',
    },
    {
      icon: Shield,
      title: 'Dispute Resolution',
      description: 'In-app dispute filing with 48-hour resolution SLA.',
    },
  ];

  return (
    <section ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden"
             style={{ background: 'var(--rentify-light-teal)' }}>
      <div className="section-container">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label">Trust & Safety</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Why Trust is the Product
          </h2>
          <p className="text-lg text-[var(--rentify-gray)]">
            In a peer-to-peer rental marketplace, trust is not a feature. It is the product.
          </p>
        </div>

        {/* Verification Levels */}
        <div className={`mb-16 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h3 className="text-xl font-semibold text-[var(--rentify-navy)] mb-6 text-center"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Six-Layer Identity Verification
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {verificationLevels.map((item, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-3"
                     style={{ background: 'var(--rentify-teal)' }}>
                  <item.icon className="w-5 h-5 text-white" />
                </div>
                <div className="text-xs text-[var(--rentify-gray)] mb-1">{item.level}</div>
                <div className="text-sm font-medium text-[var(--rentify-navy)] mb-1">{item.name}</div>
                <div className="text-xs text-[var(--rentify-teal)] font-semibold">{item.impact}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Protection Features */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {protections.map((item, index) => (
            <div
              key={index}
              className={`bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-500 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
              }`}
              style={{ transitionDelay: `${300 + index * 100}ms` }}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                   style={{ background: 'var(--rentify-light-teal)' }}>
                <item.icon className="w-6 h-6 text-[var(--rentify-teal)]" />
              </div>
              <h4 className="text-lg font-semibold text-[var(--rentify-navy)] mb-2"
                  style={{ fontFamily: 'Fraunces, serif' }}>
                {item.title}
              </h4>
              <p className="text-sm text-[var(--rentify-gray)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Roadmap Section
function RoadmapSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [activePhase, setActivePhase] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const phases = [
    {
      name: 'Phase 1: Launch',
      timeline: 'Months 1-6',
      status: 'Current',
      items: [
        'Soft launch in Karachi and Lahore',
        '500+ verified vendors onboarded',
        '10,000+ registered users target',
        'Complete identity verification system',
        'Beta testing with 200 selected users',
      ],
    },
    {
      name: 'Phase 2: Expansion',
      timeline: 'Months 7-12',
      status: 'Upcoming',
      items: [
        'Expand to 4 additional cities',
        '50,000+ registered users target',
        'Launch Rentify Premium subscription',
        'Insurance partnership agreements',
        'University ambassador program',
      ],
    },
    {
      name: 'Phase 3: Scale',
      timeline: 'Year 2',
      status: 'Planned',
      items: [
        'Full national coverage - 7+ cities',
        '200,000+ active users target',
        'Native iOS and Android apps v1.0',
        'Regional market expansion',
        'Series A fundraising',
      ],
    },
    {
      name: 'Phase 4: International',
      timeline: 'Year 3+',
      status: 'Future',
      items: [
        'Full multi-currency implementation',
        'Southeast Asian markets entry',
        '1M+ registered users milestone',
        'IPO preparation begins',
        'South Asian market dominance',
      ],
    },
  ];

  return (
    <section id="roadmap" ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden">
      <div className="section-container">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label">Growth Roadmap</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Four-Phase Journey
          </h2>
          <p className="text-lg text-[var(--rentify-gray)]">
            Our strategic roadmap to revolutionize the rental ecosystem across Pakistan and beyond.
          </p>
        </div>

        {/* Open Phase Banner */}
        <div className={`mb-12 glass-card p-6 lg:p-8 border-2 border-[var(--rentify-teal)] transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="flex flex-col lg:flex-row items-center gap-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse-glow"
                 style={{ background: 'var(--rentify-teal)' }}>
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <div className="text-center lg:text-left">
              <h3 className="text-xl lg:text-2xl font-semibold text-[var(--rentify-navy)] mb-2"
                  style={{ fontFamily: 'Fraunces, serif' }}>
                Open Phase IDEA - Now Accepting Partners
              </h3>
              <p className="text-[var(--rentify-gray)]">
                Rentify is currently in the development phase. We are actively seeking strategic partners, 
                investors, and early adopters to join our mission of creating a broker-free rental ecosystem.
              </p>
            </div>
            <button className="btn-primary flex-shrink-0">
              Partner With Us
            </button>
          </div>
        </div>

        {/* Phase Tabs */}
        <div className={`transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <Tabs value={String(activePhase)} onValueChange={(v) => setActivePhase(Number(v))} className="w-full">
            <TabsList className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-8">
              {phases.map((phase, index) => (
                <TabsTrigger
                  key={index}
                  value={String(index)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activePhase === index 
                      ? 'bg-[var(--rentify-teal)] text-white' 
                      : 'bg-[var(--rentify-light-gray)] text-[var(--rentify-navy)] hover:bg-[var(--rentify-light-teal)]'
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <span>{phase.name.split(':')[0]}</span>
                    <span className="text-xs opacity-70">{phase.timeline}</span>
                  </div>
                </TabsTrigger>
              ))}
            </TabsList>

            {phases.map((phase, index) => (
              <TabsContent key={index} value={String(index)} className="mt-0">
                <div className="bg-white rounded-2xl p-6 lg:p-8 shadow-lg">
                  <div className="flex items-center gap-4 mb-6">
                    <h3 className="text-2xl font-semibold text-[var(--rentify-navy)]"
                        style={{ fontFamily: 'Fraunces, serif' }}>
                      {phase.name}
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      phase.status === 'Current' 
                        ? 'bg-green-100 text-green-700' 
                        : phase.status === 'Upcoming'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {phase.status}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {phase.items.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-4 rounded-xl bg-[var(--rentify-light-gray)]">
                        <CheckCircle className="w-5 h-5 text-[var(--rentify-teal)] mt-0.5 flex-shrink-0" />
                        <span className="text-[var(--rentify-navy)]">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* KPI Targets */}
        <div className={`mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          {[
            { label: 'Phase 1 Target', value: '10K', metric: 'Users' },
            { label: 'Phase 2 Target', value: '50K', metric: 'Users' },
            { label: 'Year 2 Target', value: '200K', metric: 'Users' },
            { label: 'Year 3 Target', value: '1M+', metric: 'Users' },
          ].map((target, index) => (
            <div key={index} className="text-center p-6 rounded-xl bg-[var(--rentify-light-gray)]">
              <div className="text-sm text-[var(--rentify-gray)] mb-2">{target.label}</div>
              <div className="text-3xl lg:text-4xl font-semibold text-[var(--rentify-teal)] mb-1"
                   style={{ fontFamily: 'Fraunces, serif' }}>
                {target.value}
              </div>
              <div className="text-sm text-[var(--rentify-gray)]">{target.metric}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Testimonials Section
function TestimonialsSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Auto-rotate testimonials
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const testimonials = [
    {
      name: 'Ahmed Khan',
      role: 'Property Owner',
      image: '/testimonial-1.jpg',
      quote: 'Rentify helped me monetize my idle apartment. The Client Portal is incredibly intuitive, and I have earned consistent passive income without any broker hassles.',
      rating: 5,
    },
    {
      name: 'Fatima Ali',
      role: 'University Student',
      image: '/testimonial-2.jpg',
      quote: 'Finding affordable student housing was always a nightmare. Rentify made it so easy with verified listings and no broker fees. Saved me thousands!',
      rating: 5,
    },
    {
      name: 'Imran Hussain',
      role: 'Business Executive',
      image: '/testimonial-3.jpg',
      quote: 'The VIP services and transport options are exceptional. As a frequent traveler, Rentify has become my go-to platform for all rental needs.',
      rating: 5,
    },
  ];

  const userSegments = [
    { name: 'Students', benefit: '60-80% cost savings', icon: Users },
    { name: 'Travelers', benefit: '3-min booking', icon: Globe },
    { name: 'Families', benefit: 'No long-term commitment', icon: Home },
    { name: 'Businesses', benefit: '40-70% fleet savings', icon: Building2 },
    { name: 'Vendors', benefit: 'Passive income stream', icon: TrendingUp },
  ];

  return (
    <section ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden"
             style={{ background: 'var(--rentify-light-gray)' }}>
      <div className="section-container">
        {/* Header */}
        <div className={`text-center max-w-2xl mx-auto mb-16 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="section-label">Testimonials</div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-[var(--rentify-navy)] mb-4"
              style={{ fontFamily: 'Fraunces, serif' }}>
            What Our Community Says
          </h2>
          <p className="text-lg text-[var(--rentify-gray)]">
            Real stories from renters and property owners across Pakistan
          </p>
        </div>

        {/* Testimonial Carousel */}
        <div className={`relative max-w-4xl mx-auto mb-20 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="glass-card p-8 lg:p-12">
            <div className="flex flex-col lg:flex-row items-center gap-8">
              {/* Avatar */}
              <div className="relative">
                <div className="w-24 h-24 lg:w-32 lg:h-32 rounded-full overflow-hidden border-4 border-[var(--rentify-teal)]">
                  <img 
                    src={testimonials[activeIndex].image} 
                    alt={testimonials[activeIndex].name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full flex items-center justify-center"
                     style={{ background: 'var(--rentify-gold)' }}>
                  <Star className="w-5 h-5 text-white fill-white" />
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 text-center lg:text-left">
                <div className="flex justify-center lg:justify-start gap-1 mb-4">
                  {[...Array(testimonials[activeIndex].rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-[var(--rentify-gold)] fill-[var(--rentify-gold)]" />
                  ))}
                </div>
                <p className="text-lg lg:text-xl text-[var(--rentify-navy)] mb-6 italic">
                  &ldquo;{testimonials[activeIndex].quote}&rdquo;
                </p>
                <div>
                  <div className="font-semibold text-[var(--rentify-navy)]"
                       style={{ fontFamily: 'Fraunces, serif' }}>
                    {testimonials[activeIndex].name}
                  </div>
                  <div className="text-sm text-[var(--rentify-gray)]">
                    {testimonials[activeIndex].role}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Dots */}
          <div className="flex justify-center gap-3 mt-6">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setActiveIndex(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  activeIndex === index 
                    ? 'bg-[var(--rentify-teal)] w-8' 
                    : 'bg-[var(--rentify-border)] hover:bg-[var(--rentify-teal)]/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* User Segments */}
        <div className={`transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h3 className="text-xl font-semibold text-[var(--rentify-navy)] mb-6 text-center"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Value for Every User Segment
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {userSegments.map((segment, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-5 text-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3"
                     style={{ background: 'var(--rentify-light-teal)' }}>
                  <segment.icon className="w-6 h-6 text-[var(--rentify-teal)]" />
                </div>
                <div className="font-medium text-[var(--rentify-navy)] mb-1">{segment.name}</div>
                <div className="text-xs text-[var(--rentify-teal)]">{segment.benefit}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// CTA Section
function CTASection() {
  const [isVisible, setIsVisible] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="py-24 lg:py-32 relative overflow-hidden"
             style={{ background: 'var(--rentify-navy)' }}>
      {/* Animated Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20 animate-orbit"
             style={{ background: 'radial-gradient(circle, rgba(28, 166, 172, 0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-15 animate-float-slow"
             style={{ background: 'radial-gradient(circle, rgba(28, 166, 172, 0.3) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      </div>

      <div className="section-container relative z-10">
        <div className={`max-w-3xl mx-auto text-center transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-white mb-6"
              style={{ fontFamily: 'Fraunces, serif' }}>
            Ready to Find Your Perfect Home?
          </h2>
          <p className="text-lg text-white/70 mb-10">
            Join thousands of happy renters and property owners on Rentify today. 
            Experience the future of rentals - broker-free, secure, and effortless.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button 
              className="px-8 py-4 rounded-full font-medium text-base transition-all duration-300 hover:scale-105"
              style={{ background: 'var(--rentify-teal)', color: 'white' }}
              onClick={() => setShowDialog(true)}
            >
              Get Started Free
            </button>
            <button 
              className="px-8 py-4 rounded-full font-medium text-base transition-all duration-300 hover:scale-105 border-2 border-white/30 text-white hover:bg-white/10"
              onClick={() => setShowDialog(true)}
            >
              Browse Listings
            </button>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap justify-center gap-8 mt-12 pt-8 border-t border-white/10">
            {[
              { icon: Shield, label: 'Secure Platform' },
              { icon: CheckCircle, label: 'Verified Listings' },
              { icon: Users, label: '10K+ Users' },
            ].map((badge, index) => (
              <div key={index} className="flex items-center gap-2 text-white/60">
                <badge.icon className="w-5 h-5" />
                <span className="text-sm">{badge.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Coming Soon Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center" style={{ fontFamily: 'Fraunces, serif' }}>
              Coming Soon!
            </DialogTitle>
            <DialogDescription className="text-center">
              Rentify is currently in development. Join our waitlist to be notified when we launch.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" placeholder="Enter your email" type="email" />
            </div>
            <Button className="w-full btn-primary">
              Join Waitlist
            </Button>
            <p className="text-xs text-center text-[var(--rentify-gray)]">
              Be the first to experience the future of rentals.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// Footer
function Footer() {
  const [isVisible, setIsVisible] = useState(false);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (footerRef.current) {
      observer.observe(footerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const quickLinks = ['Home', 'About Us', 'Categories', 'How It Works', 'Roadmap'];
  const resources = ['Blog', 'Help Center', 'Privacy Policy', 'Terms of Service'];
  const contact = [
    { icon: Mail, text: 'hello@rentify.com' },
    { icon: Phone, text: '+92 312 640 6045' },
    { icon: MapPin, text: 'Karachi, Pakistan' },
  ];

  return (
    <footer ref={footerRef} className="py-16 lg:py-20" style={{ background: '#071225' }}>
      <div className="section-container">
        <div className={`grid sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 mb-12 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <a href="#home" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                   style={{ background: 'var(--rentify-teal)' }}>
                <Home className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-semibold text-white" style={{ fontFamily: 'Fraunces, serif' }}>
                Rentify
              </span>
            </a>
            <p className="text-white/60 text-sm mb-6 leading-relaxed">
              Making rental living simple, transparent, and human. 
              Pakistan-First, International-Ready.
            </p>
            <div className="flex gap-3">
              {['Facebook', 'Twitter', 'Instagram', 'LinkedIn'].map((_, index) => (
                <a
                  key={index}
                  href="#"
                  className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-white/60 hover:bg-[var(--rentify-teal)] hover:text-white transition-all duration-300"
                >
                  <Globe className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold mb-4" style={{ fontFamily: 'Fraunces, serif' }}>
              Quick Links
            </h4>
            <ul className="space-y-3">
              {quickLinks.map((link, index) => (
                <li key={index}>
                  <a 
                    href={`#${link.toLowerCase().replace(' ', '-')}`}
                    className="text-white/60 text-sm hover:text-[var(--rentify-teal)] transition-colors inline-flex items-center gap-1 group"
                  >
                    {link}
                    <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-white font-semibold mb-4" style={{ fontFamily: 'Fraunces, serif' }}>
              Resources
            </h4>
            <ul className="space-y-3">
              {resources.map((link, index) => (
                <li key={index}>
                  <a 
                    href="#"
                    className="text-white/60 text-sm hover:text-[var(--rentify-teal)] transition-colors inline-flex items-center gap-1 group"
                  >
                    {link}
                    <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-4" style={{ fontFamily: 'Fraunces, serif' }}>
              Contact
            </h4>
            <ul className="space-y-3">
              {contact.map((item, index) => (
                <li key={index} className="flex items-center gap-3">
                  <item.icon className="w-4 h-4 text-[var(--rentify-teal)]" />
                  <span className="text-white/60 text-sm">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={`pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
          <p className="text-white/40 text-sm text-center sm:text-left">
            &copy; 2025 Rentify. Concept, Vision & Design by Yaqoot Nawab. All Rights Reserved.
          </p>
          <div className="flex items-center gap-2 text-white/40 text-sm">
            <span>Open Phase IDEA</span>
            <span className="w-1 h-1 rounded-full bg-[var(--rentify-teal)]" />
            <span>Pakistan-First</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Main App
function App() {
  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main>
        <HeroSection />
        <AboutSection />
        <CategoriesSection />
        <ProcessSection />
        <SystemsSection />
        <TrustSafetySection />
        <RoadmapSection />
        <TestimonialsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
