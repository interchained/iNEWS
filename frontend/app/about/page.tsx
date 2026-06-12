"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Globe,
  Server,
  Newspaper,
  Radio,
  TrendingUp,
  ChevronRight,
  Activity,
  Rocket,
  Coins,
  Zap,
  Wallet,
  Shield,
  GitBranch,
  Users,
  Target,
  Calendar,
  Cpu,
  Link2,
  Vote,
  ExternalLink,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import AboutOracleChat from "@/app/components/AboutOracleChat";
import AnimatedPatternBackground from "@/app/components/AnimatedPatternBackground";
import MultiPlanetaryScene from "@/app/components/MultiPlanetaryScene";

gsap.registerPlugin(ScrollTrigger);

const teamMembers = [
  {
    name: "_arab_e",
    role: "Ambassador",
    image: "/team/_arab_e_1762546729199.jpg",
    twitter: "https://x.com/_arab_e",
    username: "_arab_e",
  },
  {
    name: "_dearabdul",
    role: "Ambassador",
    image: "/team/_dearabdul_1762546729194.jpg",
    twitter: "https://x.com/_dearabdul",
    username: "_dearabdul",
  },
  {
    name: "_elsuraj",
    role: "Ambassador",
    image: "/team/_elsuraj_1762546729195.jpg",
    twitter: "https://x.com/_elsuraj",
    username: "_elsuraj",
  },
  {
    name: "_ik804",
    role: "Ambassador",
    image: "/team/_ik804_1762546729195.jpg",
    twitter: "https://x.com/_ik804",
    username: "_ik804",
  },
  {
    name: "_rumaisah",
    role: "Ambassador",
    image: "/team/_rumaisah_1762546729196.jpg",
    twitter: "https://x.com/_rumaisah",
    username: "_rumaisah",
  },
  {
    name: "_thrax2",
    role: "Ambassador",
    image: "/team/_thrax2_1762546729196.jpg",
    twitter: "https://x.com/_thrax2",
    username: "_thrax2",
  },
  {
    name: "0x_bello",
    role: "Ambassador",
    image: "/team/0x_bello_1762546729196.jpg",
    twitter: "https://x.com/0x_bello",
    username: "0x_bello",
  },
  {
    name: "0xfiredropper",
    role: "Ambassador",
    image: "/team/0xfiredropper_1762546729196.jpg",
    twitter: "https://x.com/0xfiredropper",
    username: "0xfiredropper",
  },
  {
    name: "0xhumblewins",
    role: "Ambassador",
    image: "/team/0xhumblewins_1762546729196.jpg",
    twitter: "https://x.com/0xhumblewins",
    username: "0xhumblewins",
  },
  {
    name: "0xjoel__",
    role: "Ambassador",
    image: "/team/0xjoel___1762546729197.jpg",
    twitter: "https://x.com/0xjoel__",
    username: "0xjoel__",
  },
  {
    name: "0xjoshdegreat",
    role: "Ambassador",
    image: "/team/0xjoshdegreat_1762546729197.jpg",
    twitter: "https://x.com/0xjoshdegreat",
    username: "0xjoshdegreat",
  },
  {
    name: "0xmautin",
    role: "Ambassador",
    image: "/team/0xmautin_1762546729197.jpg",
    twitter: "https://x.com/0xmautin",
    username: "0xmautin",
  },
  {
    name: "4table",
    role: "Ambassador",
    image: "/team/4table.jpg",
    twitter: "https://x.com/4table",
    username: "4table",
  },
  {
    name: "65okikiola",
    role: "Ambassador",
    image: "/team/65okikiola_1762546729198.jpg",
    twitter: "https://x.com/65okikiola",
    username: "65okikiola",
  },
  {
    name: "a_cvptain",
    role: "Ambassador",
    image: "/team/a_cvptain_1762546729198.jpg",
    twitter: "https://x.com/a_cvptain",
    username: "a_cvptain",
  },
  {
    name: "abbarano",
    role: "Ambassador",
    image: "/team/abbarano.jpg",
    twitter: "https://x.com/abbarano",
    username: "abbarano",
  },
  {
    name: "abdrhmnmar",
    role: "Ambassador",
    image: "/team/abdrhmnmar.jpg",
    twitter: "https://x.com/abdrhmnmar",
    username: "abdrhmnmar",
  },
  {
    name: "abdrhmnmar7",
    role: "Ambassador",
    image: "/team/abdrhmnmar7_1762546729198.jpg",
    twitter: "https://x.com/abdrhmnmar7",
    username: "abdrhmnmar7",
  },
  {
    name: "abdul",
    role: "Ambassador",
    image: "/team/abdul.jpg",
    twitter: "https://x.com/abdul",
    username: "abdul",
  },
  {
    name: "abraham",
    role: "Ambassador",
    image: "/team/abraham.jpg",
    twitter: "https://x.com/abraham",
    username: "abraham",
  },
  {
    name: "abrahamsg6469",
    role: "Ambassador",
    image: "/team/abrahamsg6469_1762546729199.jpg",
    twitter: "https://x.com/abrahamsg6469",
    username: "abrahamsg6469",
  },
  {
    name: "abubakar",
    role: "Ambassador",
    image: "/team/abubakar.jpg",
    twitter: "https://x.com/abubakar",
    username: "abubakar",
  },
  {
    name: "abubakarbbg9",
    role: "Ambassador",
    image: "/team/abubakarbbg9_1762546729199.jpg",
    twitter: "https://x.com/abubakarbbg9",
    username: "abubakarbbg9",
  },
  {
    name: "adamah",
    role: "Ambassador",
    image: "/team/adamah.jpg",
    twitter: "https://x.com/adamah",
    username: "adamah",
  },
  {
    name: "adamah_ml",
    role: "Ambassador",
    image: "/team/adamah_ml_1762546729199.jpg",
    twitter: "https://x.com/adamah_ml",
    username: "adamah_ml",
  },
  {
    name: "adamsalmah17592",
    role: "Ambassador",
    image: "/team/adamsalmah17592_1762547060976.jpg",
    twitter: "https://x.com/adamsalmah17592",
    username: "adamsalmah17592",
  },
  {
    name: "ade_web3_",
    role: "Ambassador",
    image: "/team/ade_web3__1762547060977.jpg",
    twitter: "https://x.com/ade_web3_",
    username: "ade_web3_",
  },
  {
    name: "ademidotunobg",
    role: "Ambassador",
    image: "/team/ademidotunobg_1762547060977.jpg",
    twitter: "https://x.com/ademidotunobg",
    username: "ademidotunobg",
  },
  {
    name: "ademola0502",
    role: "Ambassador",
    image: "/team/ademola0502_1762547060977.jpg",
    twitter: "https://x.com/ademola0502",
    username: "ademola0502",
  },
  {
    name: "adenolajamiu2",
    role: "Ambassador",
    image: "/team/adenolajamiu2_1762547060977.jpg",
    twitter: "https://x.com/adenolajamiu2",
    username: "adenolajamiu2",
  },
  {
    name: "adib2410119",
    role: "Ambassador",
    image: "/team/adib2410119_1762547060978.jpg",
    twitter: "https://x.com/adib2410119",
    username: "adib2410119",
  },
  {
    name: "ahmadeycrypto",
    role: "Ambassador",
    image: "/team/ahmadeycrypto_1762547060978.jpg",
    twitter: "https://x.com/ahmadeycrypto",
    username: "ahmadeycrypto",
  },
  {
    name: "ajalaji_clone",
    role: "Ambassador",
    image: "/team/ajalaji_clone_1762547060978.jpg",
    twitter: "https://x.com/ajalaji_clone",
    username: "ajalaji_clone",
  },
  {
    name: "alhajimali01",
    role: "Ambassador",
    image: "/team/alhajimali01_1762547060978.jpg",
    twitter: "https://x.com/alhajimali01",
    username: "alhajimali01",
  },
  {
    name: "allan150187041",
    role: "Ambassador",
    image: "/team/allan150187041_1762547060979.jpg",
    twitter: "https://x.com/allan150187041",
    username: "allan150187041",
  },
  {
    name: "amajeedou",
    role: "Ambassador",
    image: "/team/amajeedou_1762547060979.jpg",
    twitter: "https://x.com/amajeedou",
    username: "amajeedou",
  },
  {
    name: "ambeti0",
    role: "Ambassador",
    image: "/team/ambeti0_1762547060979.jpg",
    twitter: "https://x.com/ambeti0",
    username: "ambeti0",
  },
  {
    name: "ameenuh_n",
    role: "Ambassador",
    image: "/team/ameenuh_n_1762547060980.jpg",
    twitter: "https://x.com/ameenuh_n",
    username: "ameenuh_n",
  },
  {
    name: "arab",
    role: "Ambassador",
    image: "/team/arab.jpg",
    twitter: "https://x.com/arab",
    username: "arab",
  },
  {
    name: "armmarr01",
    role: "Ambassador",
    image: "/team/armmarr01_1762547060980.jpg",
    twitter: "https://x.com/armmarr01",
    username: "armmarr01",
  },
  {
    name: "asosa_100",
    role: "Ambassador",
    image: "/team/asosa_100_1762547060980.jpg",
    twitter: "https://x.com/asosa_100",
    username: "asosa_100",
  },
  {
    name: "assudaniee",
    role: "Ambassador",
    image: "/team/assudaniee_1762547060980.jpg",
    twitter: "https://x.com/assudaniee",
    username: "assudaniee",
  },
  {
    name: "atim_law2",
    role: "Ambassador",
    image: "/team/atim_law2_1762547060981.jpg",
    twitter: "https://x.com/atim_law2",
    username: "atim_law2",
  },
  {
    name: "auharuna",
    role: "Ambassador",
    image: "/team/auharuna_1762547060981.jpg",
    twitter: "https://x.com/auharuna",
    username: "auharuna",
  },
  {
    name: "auykumo",
    role: "Ambassador",
    image: "/team/auykumo_1762547060976.jpg",
    twitter: "https://x.com/auykumo",
    username: "auykumo",
  },
  {
    name: "ayobamibig",
    role: "Ambassador",
    image: "/team/ayobamibig_1762547099242.jpg",
    twitter: "https://x.com/ayobamibig",
    username: "ayobamibig",
  },
  {
    name: "beejay0x",
    role: "Ambassador",
    image: "/team/beejay0x_1762547099242.jpg",
    twitter: "https://x.com/beejay0x",
    username: "beejay0x",
  },
  {
    name: "bello",
    role: "Ambassador",
    image: "/team/bello.jpg",
    twitter: "https://x.com/bello",
    username: "bello",
  },
  {
    name: "bigalienguru",
    role: "Ambassador",
    image: "/team/bigalienguru_1762547099243.jpg",
    twitter: "https://x.com/bigalienguru",
    username: "bigalienguru",
  },
  {
    name: "binadam9080",
    role: "Ambassador",
    image: "/team/binadam9080_1762547099243.jpg",
    twitter: "https://x.com/binadam9080",
    username: "binadam9080",
  },
  {
    name: "binyxt",
    role: "Ambassador",
    image: "/team/binyxt_1762547099243.jpg",
    twitter: "https://x.com/binyxt",
    username: "binyxt",
  },
  {
    name: "blockbuilder0",
    role: "Ambassador",
    image: "/team/blockbuilder0_1762547099243.jpg",
    twitter: "https://x.com/blockbuilder0",
    username: "blockbuilder0",
  },
  {
    name: "bluerayvip",
    role: "Ambassador",
    image: "/team/bluerayvip_1762547099244.jpg",
    twitter: "https://x.com/bluerayvip",
    username: "bluerayvip",
  },
  {
    name: "boseni65",
    role: "Ambassador",
    image: "/team/boseni65_1762547099244.jpg",
    twitter: "https://x.com/boseni65",
    username: "boseni65",
  },
  {
    name: "boyloner0",
    role: "Ambassador",
    image: "/team/boyloner0_1762547099244.jpg",
    twitter: "https://x.com/boyloner0",
    username: "boyloner0",
  },
  {
    name: "broken_of_web3",
    role: "Ambassador",
    image: "/team/broken_of_web3_1762547099244.jpg",
    twitter: "https://x.com/broken_of_web3",
    username: "broken_of_web3",
  },
  {
    name: "bsola0",
    role: "Ambassador",
    image: "/team/bsola0_1762547099245.jpg",
    twitter: "https://x.com/bsola0",
    username: "bsola0",
  },
  {
    name: "bukar5971",
    role: "Ambassador",
    image: "/team/bukar5971_1762547099245.jpg",
    twitter: "https://x.com/bukar5971",
    username: "bukar5971",
  },
  {
    name: "bundle0x",
    role: "Ambassador",
    image: "/team/bundle0x_1762547099245.jpg",
    twitter: "https://x.com/bundle0x",
    username: "bundle0x",
  },
  {
    name: "chiagoziedarli2",
    role: "Ambassador",
    image: "/team/chiagoziedarli2_1762547099245.jpg",
    twitter: "https://x.com/chiagoziedarli2",
    username: "chiagoziedarli2",
  },
  {
    name: "chidelight21",
    role: "Ambassador",
    image: "/team/chidelight21_1762547099246.jpg",
    twitter: "https://x.com/chidelight21",
    username: "chidelight21",
  },
  {
    name: "chiefofjudge",
    role: "Ambassador",
    image: "/team/chiefofjudge_1762547099246.jpg",
    twitter: "https://x.com/chiefofjudge",
    username: "chiefofjudge",
  },
  {
    name: "chommmiee",
    role: "Ambassador",
    image: "/team/chommmiee_1762547099246.jpg",
    twitter: "https://x.com/chommmiee",
    username: "chommmiee",
  },
  {
    name: "ciphercore_x",
    role: "Ambassador",
    image: "/team/ciphercore_x_1762547099246.jpg",
    twitter: "https://x.com/ciphercore_x",
    username: "ciphercore_x",
  },
  {
    name: "coinara_crypto",
    role: "Ambassador",
    image: "/team/coinara_crypto_1762547099241.jpg",
    twitter: "https://x.com/coinara_crypto",
    username: "coinara_crypto",
  },
  {
    name: "creativityengr",
    role: "Ambassador",
    image: "/team/creativityengr_1762547112447.jpg",
    twitter: "https://x.com/creativityengr",
    username: "creativityengr",
  },
  {
    name: "crypto_guru1023",
    role: "Ambassador",
    image: "/team/crypto_guru1023_1762547112447.jpg",
    twitter: "https://x.com/crypto_guru1023",
    username: "crypto_guru1023",
  },
  {
    name: "cryptoag01",
    role: "Ambassador",
    image: "/team/cryptoag01_1762547112447.jpg",
    twitter: "https://x.com/cryptoag01",
    username: "cryptoag01",
  },
  {
    name: "cryptodrifter01",
    role: "Ambassador",
    image: "/team/cryptodrifter01_1762547112448.jpg",
    twitter: "https://x.com/cryptodrifter01",
    username: "cryptodrifter01",
  },
  {
    name: "cryptoguru",
    role: "Ambassador",
    image: "/team/cryptoguru_1762547112448.jpg",
    twitter: "https://x.com/cryptoguru",
    username: "cryptoguru",
  },
  {
    name: "cryptoknight85",
    role: "Ambassador",
    image: "/team/cryptoknight85_1762547112448.jpg",
    twitter: "https://x.com/cryptoknight85",
    username: "cryptoknight85",
  },
  {
    name: "cvptain",
    role: "Ambassador",
    image: "/team/cvptain.jpg",
    twitter: "https://x.com/cvptain",
    username: "cvptain",
  },
  {
    name: "cypto_crier1",
    role: "Ambassador",
    image: "/team/cypto_crier1_1762547112448.jpg",
    twitter: "https://x.com/cypto_crier1",
    username: "cypto_crier1",
  },
  {
    name: "danboy_97",
    role: "Ambassador",
    image: "/team/danboy_97_1762547112448.jpg",
    twitter: "https://x.com/danboy_97",
    username: "danboy_97",
  },
  {
    name: "danielmax247",
    role: "Ambassador",
    image: "/team/danielmax247_1762547112449.jpg",
    twitter: "https://x.com/danielmax247",
    username: "danielmax247",
  },
  {
    name: "danielokafor123",
    role: "Ambassador",
    image: "/team/danielokafor123_1762547112449.jpg",
    twitter: "https://x.com/danielokafor123",
    username: "danielokafor123",
  },
  {
    name: "danshanux",
    role: "Ambassador",
    image: "/team/danshanux_1762547112449.jpg",
    twitter: "https://x.com/danshanux",
    username: "danshanux",
  },
  {
    name: "danvibe100",
    role: "Ambassador",
    image: "/team/danvibe100_1762547112449.jpg",
    twitter: "https://x.com/danvibe100",
    username: "danvibe100",
  },
  {
    name: "deenarh07",
    role: "Ambassador",
    image: "/team/deenarh07_1762547112450.jpg",
    twitter: "https://x.com/deenarh07",
    username: "deenarh07",
  },
  {
    name: "deenymadaki",
    role: "Ambassador",
    image: "/team/deenymadaki_1762547112450.jpg",
    twitter: "https://x.com/deenymadaki",
    username: "deenymadaki",
  },
  {
    name: "defibvilder7",
    role: "Ambassador",
    image: "/team/defibvilder7_1762547112450.jpg",
    twitter: "https://x.com/defibvilder7",
    username: "defibvilder7",
  },
  {
    name: "dile97272",
    role: "Ambassador",
    image: "/team/dile97272_1762547112450.jpg",
    twitter: "https://x.com/dile97272",
    username: "dile97272",
  },
  {
    name: "diwadavid",
    role: "Ambassador",
    image: "/team/diwadavid_1762547112450.jpg",
    twitter: "https://x.com/diwadavid",
    username: "diwadavid",
  },
  {
    name: "diyvaofweb3",
    role: "Ambassador",
    image: "/team/diyvaofweb3_1762547112451.jpg",
    twitter: "https://x.com/diyvaofweb3",
    username: "diyvaofweb3",
  },
  {
    name: "dokherself",
    role: "Ambassador",
    image: "/team/dokherself_1762547112451.jpg",
    twitter: "https://x.com/dokherself",
    username: "dokherself",
  },
  {
    name: "drsmart04",
    role: "Ambassador",
    image: "/team/drsmart04_1762547112447.jpg",
    twitter: "https://x.com/drsmart04",
    username: "drsmart04",
  },
  {
    name: "dynaxxd",
    role: "Ambassador",
    image: "/team/dynaxxd_1762547122992.jpg",
    twitter: "https://x.com/dynaxxd",
    username: "dynaxxd",
  },
  {
    name: "edidiongsa22211",
    role: "Ambassador",
    image: "/team/edidiongsa22211_1762547122992.jpg",
    twitter: "https://x.com/edidiongsa22211",
    username: "edidiongsa22211",
  },
  {
    name: "edwin_etta",
    role: "Ambassador",
    image: "/team/edwin_etta_1762547122993.jpg",
    twitter: "https://x.com/edwin_etta",
    username: "edwin_etta",
  },
  {
    name: "eeazyyy_",
    role: "Ambassador",
    image: "/team/eeazyyy__1762547122993.jpg",
    twitter: "https://x.com/eeazyyy_",
    username: "eeazyyy_",
  },
  {
    name: "ehmitopaz",
    role: "Ambassador",
    image: "/team/ehmitopaz_1762547122993.jpg",
    twitter: "https://x.com/ehmitopaz",
    username: "ehmitopaz",
  },
  {
    name: "elsuraj",
    role: "Ambassador",
    image: "/team/elsuraj.jpg",
    twitter: "https://x.com/elsuraj",
    username: "elsuraj",
  },
  {
    name: "engraliyuidris2",
    role: "Ambassador",
    image: "/team/engraliyuidris2_1762547122993.jpg",
    twitter: "https://x.com/engraliyuidris2",
    username: "engraliyuidris2",
  },
  {
    name: "evansukara1",
    role: "Ambassador",
    image: "/team/evansukara1_1762547122994.jpg",
    twitter: "https://x.com/evansukara1",
    username: "evansukara1",
  },
  {
    name: "faithudom296432",
    role: "Ambassador",
    image: "/team/faithudom296432_1762547122994.jpg",
    twitter: "https://x.com/faithudom296432",
    username: "faithudom296432",
  },
  {
    name: "famouzdefi",
    role: "Ambassador",
    image: "/team/famouzdefi_1762547122994.jpg",
    twitter: "https://x.com/famouzdefi",
    username: "famouzdefi",
  },
  {
    name: "faskari001",
    role: "Ambassador",
    image: "/team/faskari001_1762547122994.jpg",
    twitter: "https://x.com/faskari001",
    username: "faskari001",
  },
  {
    name: "fatimabadam",
    role: "Ambassador",
    image: "/team/fatimabadam_1762547122995.jpg",
    twitter: "https://x.com/fatimabadam",
    username: "fatimabadam",
  },
  {
    name: "fauxyfyn",
    role: "Ambassador",
    image: "/team/fauxyfyn_1762547122995.jpg",
    twitter: "https://x.com/fauxyfyn",
    username: "fauxyfyn",
  },
  {
    name: "fave_mikey",
    role: "Ambassador",
    image: "/team/fave_mikey_1762547122995.jpg",
    twitter: "https://x.com/fave_mikey",
    username: "fave_mikey",
  },
  {
    name: "fazzyy58",
    role: "Ambassador",
    image: "/team/fazzyy58_1762547122995.jpg",
    twitter: "https://x.com/fazzyy58",
    username: "fazzyy58",
  },
  {
    name: "firedropper",
    role: "Ambassador",
    image: "/team/firedropper.jpg",
    twitter: "https://x.com/firedropper",
    username: "firedropper",
  },
  {
    name: "firji30",
    role: "Ambassador",
    image: "/team/firji30_1762547122996.jpg",
    twitter: "https://x.com/firji30",
    username: "firji30",
  },
  {
    name: "folushola5",
    role: "Ambassador",
    image: "/team/folushola5_1762547122996.jpg",
    twitter: "https://x.com/folushola5",
    username: "folushola5",
  },
  {
    name: "frekymike",
    role: "Ambassador",
    image: "/team/frekymike_1762547122996.jpg",
    twitter: "https://x.com/frekymike",
    username: "frekymike",
  },
  {
    name: "gemkubiat",
    role: "Ambassador",
    image: "/team/gemkubiat_1762547122996.jpg",
    twitter: "https://x.com/gemkubiat",
    username: "gemkubiat",
  },
  {
    name: "gojo_onchained",
    role: "Ambassador",
    image: "/team/gojo_onchained_1762547122996.jpg",
    twitter: "https://x.com/gojo_onchained",
    username: "gojo_onchained",
  },
  {
    name: "goodness_web3",
    role: "Ambassador",
    image: "/team/goodness_web3_1762547122992.jpg",
    twitter: "https://x.com/goodness_web3",
    username: "goodness_web3",
  },
  {
    name: "greight_bwoy",
    role: "Ambassador",
    image: "/team/greight_bwoy_1762547132152.jpg",
    twitter: "https://x.com/greight_bwoy",
    username: "greight_bwoy",
  },
  {
    name: "h0ly_crypt",
    role: "Ambassador",
    image: "/team/h0ly_crypt_1762547132153.jpg",
    twitter: "https://x.com/h0ly_crypt",
    username: "h0ly_crypt",
  },
  {
    name: "halifamtfa",
    role: "Ambassador",
    image: "/team/halifamtfa_1762547132153.jpg",
    twitter: "https://x.com/halifamtfa",
    username: "halifamtfa",
  },
  {
    name: "halima_musa1",
    role: "Ambassador",
    image: "/team/halima_musa1_1762547132153.jpg",
    twitter: "https://x.com/halima_musa1",
    username: "halima_musa1",
  },
  {
    name: "hannahkrypt",
    role: "Ambassador",
    image: "/team/hannahkrypt_1762547132153.jpg",
    twitter: "https://x.com/hannahkrypt",
    username: "hannahkrypt",
  },
  {
    name: "harryessie7999",
    role: "Ambassador",
    image: "/team/harryessie7999_1762547132154.jpg",
    twitter: "https://x.com/harryessie7999",
    username: "harryessie7999",
  },
  {
    name: "hassan_yks",
    role: "Ambassador",
    image: "/team/hassan_yks_1762547132154.jpg",
    twitter: "https://x.com/hassan_yks",
    username: "hassan_yks",
  },
  {
    name: "hayatu8382",
    role: "Ambassador",
    image: "/team/hayatu8382_1762547132154.jpg",
    twitter: "https://x.com/hayatu8382",
    username: "hayatu8382",
  },
  {
    name: "hojaydice",
    role: "Ambassador",
    image: "/team/hojaydice_1762547132154.jpg",
    twitter: "https://x.com/hojaydice",
    username: "hojaydice",
  },
  {
    name: "humblewins",
    role: "Ambassador",
    image: "/team/humblewins.jpg",
    twitter: "https://x.com/humblewins",
    username: "humblewins",
  },
  {
    name: "husseinimu36006",
    role: "Ambassador",
    image: "/team/husseinimu36006_1762547132155.jpg",
    twitter: "https://x.com/husseinimu36006",
    username: "husseinimu36006",
  },
  {
    name: "i_ahm_frank",
    role: "Ambassador",
    image: "/team/i_ahm_frank_1762547132155.jpg",
    twitter: "https://x.com/i_ahm_frank",
    username: "i_ahm_frank",
  },
  {
    name: "i_kidspicy",
    role: "Ambassador",
    image: "/team/i_kidspicy_1762547132155.jpg",
    twitter: "https://x.com/i_kidspicy",
    username: "i_kidspicy",
  },
  {
    name: "iam_fherax",
    role: "Ambassador",
    image: "/team/iam_fherax_1762547132155.jpg",
    twitter: "https://x.com/iam_fherax",
    username: "iam_fherax",
  },
  {
    name: "iam_idreess",
    role: "Ambassador",
    image: "/team/iam_idreess_1762547132156.jpg",
    twitter: "https://x.com/iam_idreess",
    username: "iam_idreess",
  },
  {
    name: "iamcoldnas100",
    role: "Ambassador",
    image: "/team/iamcoldnas100_1762547132156.jpg",
    twitter: "https://x.com/iamcoldnas100",
    username: "iamcoldnas100",
  },
  {
    name: "ibadmos47863",
    role: "Ambassador",
    image: "/team/ibadmos47863_1762547132156.jpg",
    twitter: "https://x.com/ibadmos47863",
    username: "ibadmos47863",
  },
  {
    name: "ibomcrypto",
    role: "Ambassador",
    image: "/team/ibomcrypto_1762547132156.jpg",
    twitter: "https://x.com/ibomcrypto",
    username: "ibomcrypto",
  },
  {
    name: "ibrahimtelabaw3",
    role: "Ambassador",
    image: "/team/ibrahimtelabaw3_1762547132157.jpg",
    twitter: "https://x.com/ibrahimtelabaw3",
    username: "ibrahimtelabaw3",
  },
  {
    name: "ibridrapid",
    role: "Ambassador",
    image: "/team/ibridrapid_1762547132157.jpg",
    twitter: "https://x.com/ibridrapid",
    username: "ibridrapid",
  },
  {
    name: "ik804",
    role: "Ambassador",
    image: "/team/ik804.jpg",
    twitter: "https://x.com/ik804",
    username: "ik804",
  },
  {
    name: "infoedywizzy",
    role: "Ambassador",
    image: "/team/infoedywizzy_1762547132152.jpg",
    twitter: "https://x.com/infoedywizzy",
    username: "infoedywizzy",
  },
  {
    name: "insidernewstr",
    role: "Ambassador",
    image: "/team/insidernewstr_1762547144292.jpg",
    twitter: "https://x.com/insidernewstr",
    username: "insidernewstr",
  },
  {
    name: "interchained",
    role: "Ambassador",
    image: "/team/interchained_1762547144292.jpg",
    twitter: "https://x.com/interchained",
    username: "interchained",
  },
  {
    name: "isahdansule",
    role: "Ambassador",
    image: "/team/isahdansule_1762547144292.jpg",
    twitter: "https://x.com/isahdansule",
    username: "isahdansule",
  },
  {
    name: "jerryukim",
    role: "Ambassador",
    image: "/team/jerryukim_1762547144292.jpg",
    twitter: "https://x.com/jerryukim",
    username: "jerryukim",
  },
  {
    name: "joel",
    role: "Ambassador",
    image: "/team/joel.jpg",
    twitter: "https://x.com/joel",
    username: "joel",
  },
  {
    name: "johnraphael300",
    role: "Ambassador",
    image: "/team/johnraphael300_1762547144293.jpg",
    twitter: "https://x.com/johnraphael300",
    username: "johnraphael300",
  },
  {
    name: "josh",
    role: "Ambassador",
    image: "/team/josh.jpg",
    twitter: "https://x.com/josh",
    username: "josh",
  },
  {
    name: "jumane22",
    role: "Ambassador",
    image: "/team/jumane22_1762547144293.jpg",
    twitter: "https://x.com/jumane22",
    username: "jumane22",
  },
  {
    name: "junestarrrr",
    role: "Ambassador",
    image: "/team/junestarrrr_1762547144293.jpg",
    twitter: "https://x.com/junestarrrr",
    username: "junestarrrr",
  },
  {
    name: "junior_crypto_0",
    role: "Ambassador",
    image: "/team/junior_crypto_0_1762547144294.jpg",
    twitter: "https://x.com/junior_crypto_0",
    username: "junior_crypto_0",
  },
  {
    name: "justrealgold",
    role: "Ambassador",
    image: "/team/justrealgold_1762547144294.jpg",
    twitter: "https://x.com/justrealgold",
    username: "justrealgold",
  },
  {
    name: "k_patrick4772",
    role: "Ambassador",
    image: "/team/k_patrick4772_1762547144294.jpg",
    twitter: "https://x.com/k_patrick4772",
    username: "k_patrick4772",
  },
  {
    name: "kaliphatex",
    role: "Ambassador",
    image: "/team/kaliphatex_1762547144294.jpg",
    twitter: "https://x.com/kaliphatex",
    username: "kaliphatex",
  },
  {
    name: "kbash_sol",
    role: "Ambassador",
    image: "/team/kbash_sol_1762547144295.jpg",
    twitter: "https://x.com/kbash_sol",
    username: "kbash_sol",
  },
  {
    name: "kbmaikasuwa",
    role: "Ambassador",
    image: "/team/kbmaikasuwa_1762547144295.jpg",
    twitter: "https://x.com/kbmaikasuwa",
    username: "kbmaikasuwa",
  },
  {
    name: "khalifabagan",
    role: "Ambassador",
    image: "/team/khalifabagan_1762547144295.jpg",
    twitter: "https://x.com/khalifabagan",
    username: "khalifabagan",
  },
  {
    name: "khalifamaiyakii",
    role: "Ambassador",
    image: "/team/khalifamaiyakii_1762547144295.jpg",
    twitter: "https://x.com/khalifamaiyakii",
    username: "khalifamaiyakii",
  },
  {
    name: "kherlifasarki",
    role: "Ambassador",
    image: "/team/kherlifasarki_1762547144296.jpg",
    twitter: "https://x.com/kherlifasarki",
    username: "kherlifasarki",
  },
  {
    name: "labduolrazak",
    role: "Ambassador",
    image: "/team/labduolrazak_1762547144296.jpg",
    twitter: "https://x.com/labduolrazak",
    username: "labduolrazak",
  },
  {
    name: "lady_aysher",
    role: "Ambassador",
    image: "/team/lady_aysher_1762547144296.jpg",
    twitter: "https://x.com/lady_aysher",
    username: "lady_aysher",
  },
  {
    name: "lalashgusau",
    role: "Ambassador",
    image: "/team/lalashgusau_1762547144296.jpg",
    twitter: "https://x.com/lalashgusau",
    username: "lalashgusau",
  },
  {
    name: "lance",
    role: "Ambassador",
    image: "/team/lance_1762547144291.jpg",
    twitter: "https://x.com/lance",
    username: "lance",
  },
  {
    name: "leeheart_idris",
    role: "Ambassador",
    image: "/team/leeheart_idris.jpg",
    twitter: "https://x.com/leeheart_idris",
    username: "leeheart_idris",
  },
  {
    name: "loneghostweb",
    role: "Ambassador",
    image: "/team/loneghostweb.jpg",
    twitter: "https://x.com/loneghostweb",
    username: "loneghostweb",
  },
  {
    name: "lucindamorningg",
    role: "Ambassador",
    image: "/team/lucindamorningg.jpg",
    twitter: "https://x.com/lucindamorningg",
    username: "lucindamorningg",
  },
  {
    name: "m_umar_g",
    role: "Ambassador",
    image: "/team/m_umar_g.jpg",
    twitter: "https://x.com/m_umar_g",
    username: "m_umar_g",
  },
  {
    name: "maaroofmustapha",
    role: "Ambassador",
    image: "/team/maaroofmustapha.jpg",
    twitter: "https://x.com/maaroofmustapha",
    username: "maaroofmustapha",
  },
  {
    name: "maifaraweb3",
    role: "Ambassador",
    image: "/team/maifaraweb3.jpg",
    twitter: "https://x.com/maifaraweb3",
    username: "maifaraweb3",
  },
  {
    name: "mambaweb3_",
    role: "Ambassador",
    image: "/team/mambaweb3__.jpg",
    twitter: "https://x.com/mambaweb3_",
    username: "mambaweb3_",
  },
  {
    name: "manassehb74892",
    role: "Ambassador",
    image: "/team/manassehb74892.jpg",
    twitter: "https://x.com/manassehb74892",
    username: "manassehb74892",
  },
  {
    name: "mautin",
    role: "Ambassador",
    image: "/team/mautin.jpg",
    twitter: "https://x.com/mautin",
    username: "mautin",
  },
  {
    name: "mavetch",
    role: "Ambassador",
    image: "/team/mavetch.jpg",
    twitter: "https://x.com/mavetch",
    username: "mavetch",
  },
  {
    name: "medicanwar",
    role: "Ambassador",
    image: "/team/medicanwar.jpg",
    twitter: "https://x.com/medicanwar",
    username: "medicanwar",
  },
  {
    name: "meecrypt",
    role: "Ambassador",
    image: "/team/meecrypt.jpg",
    twitter: "https://x.com/meecrypt",
    username: "meecrypt",
  },
  {
    name: "miraclejsol",
    role: "Ambassador",
    image: "/team/miraclejsol.jpg",
    twitter: "https://x.com/miraclejsol",
    username: "miraclejsol",
  },
  {
    name: "miriyamah",
    role: "Ambassador",
    image: "/team/miriyamah.jpg",
    twitter: "https://x.com/miriyamah",
    username: "miriyamah",
  },
  {
    name: "mk_azeez_1",
    role: "Ambassador",
    image: "/team/mk_azeez_1.jpg",
    twitter: "https://x.com/mk_azeez_1",
    username: "mk_azeez_1",
  },
  {
    name: "modi_nex",
    role: "Ambassador",
    image: "/team/modi_nex.jpg",
    twitter: "https://x.com/modi_nex",
    username: "modi_nex",
  },
  {
    name: "moeshaimona",
    role: "Ambassador",
    image: "/team/moeshaimona.jpg",
    twitter: "https://x.com/moeshaimona",
    username: "moeshaimona",
  },
  {
    name: "moolah_s",
    role: "Ambassador",
    image: "/team/moolah_s.jpg",
    twitter: "https://x.com/moolah_s",
    username: "moolah_s",
  },
  {
    name: "mr_emejuru",
    role: "Ambassador",
    image: "/team/mr_emejuru.jpg",
    twitter: "https://x.com/mr_emejuru",
    username: "mr_emejuru",
  },
  {
    name: "mr_intentional0",
    role: "Ambassador",
    image: "/team/mr_intentional0.jpg",
    twitter: "https://x.com/mr_intentional0",
    username: "mr_intentional0",
  },
  {
    name: "mrscafex",
    role: "Ambassador",
    image: "/team/mrscafex.jpg",
    twitter: "https://x.com/mrscafex",
    username: "mrscafex",
  },
  {
    name: "muhammadsa490",
    role: "Ambassador",
    image: "/team/muhammadsa490_1762547169610.jpg",
    twitter: "https://x.com/muhammadsa490",
    username: "muhammadsa490",
  },
  {
    name: "muhammadyunusaa",
    role: "Ambassador",
    image: "/team/muhammadyunusaa_1762547169611.jpg",
    twitter: "https://x.com/muhammadyunusaa",
    username: "muhammadyunusaa",
  },
  {
    name: "muhdsaratu13830",
    role: "Ambassador",
    image: "/team/muhdsaratu13830_1762547169611.jpg",
    twitter: "https://x.com/muhdsaratu13830",
    username: "muhdsaratu13830",
  },
  {
    name: "mujahidjameal",
    role: "Ambassador",
    image: "/team/mujahidjameal_1762547169611.jpg",
    twitter: "https://x.com/mujahidjameal",
    username: "mujahidjameal",
  },
  {
    name: "mukhtarala98458",
    role: "Ambassador",
    image: "/team/mukhtarala98458_1762547169611.jpg",
    twitter: "https://x.com/mukhtarala98458",
    username: "mukhtarala98458",
  },
  {
    name: "mukhtaruthman6",
    role: "Ambassador",
    image: "/team/mukhtaruthman6_1762547169612.jpg",
    twitter: "https://x.com/mukhtaruthman6",
    username: "mukhtaruthman6",
  },
  {
    name: "rkhennedy99598",
    role: "Ambassador",
    image: "/team/rkhennedy99598_1762547177523.jpg",
    twitter: "https://x.com/rkhennedy99598",
    username: "rkhennedy99598",
  },
  {
    name: "rouhiey",
    role: "Ambassador",
    image: "/team/rouhiey_1762547177523.jpg",
    twitter: "https://x.com/rouhiey",
    username: "rouhiey",
  },
  {
    name: "rufaibena",
    role: "Ambassador",
    image: "/team/rufaibena_1762547177523.jpg",
    twitter: "https://x.com/rufaibena",
    username: "rufaibena",
  },
  {
    name: "rukmiin",
    role: "Ambassador",
    image: "/team/rukmiin_1762547177523.jpg",
    twitter: "https://x.com/rukmiin",
    username: "rukmiin",
  },
  {
    name: "rumaisah",
    role: "Ambassador",
    image: "/team/rumaisah.jpg",
    twitter: "https://x.com/rumaisah",
    username: "rumaisah",
  },
  {
    name: "sad33q_bazz",
    role: "Ambassador",
    image: "/team/sad33q_bazz_1762547177524.jpg",
    twitter: "https://x.com/sad33q_bazz",
    username: "sad33q_bazz",
  },
  {
    name: "sadikue01",
    role: "Ambassador",
    image: "/team/sadikue01_1762547177524.jpg",
    twitter: "https://x.com/sadikue01",
    username: "sadikue01",
  },
  {
    name: "safiyya323",
    role: "Ambassador",
    image: "/team/safiyya323_1762547177524.jpg",
    twitter: "https://x.com/safiyya323",
    username: "safiyya323",
  },
  {
    name: "sagir_tech",
    role: "Ambassador",
    image: "/team/sagir_tech_1762547177524.jpg",
    twitter: "https://x.com/sagir_tech",
    username: "sagir_tech",
  },
  {
    name: "salisu_musa_twd",
    role: "Ambassador",
    image: "/team/salisu_musa_twd_1762547177525.jpg",
    twitter: "https://x.com/salisu_musa_twd",
    username: "salisu_musa_twd",
  },
  {
    name: "salma_modibbo",
    role: "Ambassador",
    image: "/team/salma_modibbo_1762547177520.jpg",
    twitter: "https://x.com/salma_modibbo",
    username: "salma_modibbo",
  },
  {
    name: "samueleffi31833",
    role: "Ambassador",
    image: "/team/samueleffi31833_1762547184971.jpg",
    twitter: "https://x.com/samueleffi31833",
    username: "samueleffi31833",
  },
  {
    name: "sanishuuaib",
    role: "Ambassador",
    image: "/team/sanishuuaib_1762547184971.jpg",
    twitter: "https://x.com/sanishuuaib",
    username: "sanishuuaib",
  },
  {
    name: "satoshiequeen",
    role: "Ambassador",
    image: "/team/satoshiequeen_1762547184971.jpg",
    twitter: "https://x.com/satoshiequeen",
    username: "satoshiequeen",
  },
  {
    name: "sdksaddik",
    role: "Ambassador",
    image: "/team/sdksaddik_1762547184971.jpg",
    twitter: "https://x.com/sdksaddik",
    username: "sdksaddik",
  },
  {
    name: "sdyahaya_",
    role: "Ambassador",
    image: "/team/sdyahaya__1762547184971.jpg",
    twitter: "https://x.com/sdyahaya_",
    username: "sdyahaya_",
  },
  {
    name: "thrax",
    role: "Ambassador",
    image: "/team/thrax.jpg",
    twitter: "https://x.com/thrax",
    username: "thrax",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // ============
    // HERO: TERMINAL COMPILING TEXT
    // ============
    const letters = document.querySelectorAll(".hero-title span");
    gsap.from(letters, {
      opacity: 0,
      y: 40,
      stagger: 0.035,
      duration: 0.55,
      ease: "power2.out",
    });

    // ============
    // HERO: MAGNETIC PARALLAX (mouse reactive)
    // ============
    const hero = document.querySelector(".hero-container");
    const glow = document.querySelector(".hero-glow");

    const handleParallax = (e) => {
      const x = (window.innerWidth / 2 - e.clientX) * 0.02;
      const y = (window.innerHeight / 2 - e.clientY) * 0.02;

      gsap.to(glow, {
        x,
        y,
        duration: 0.6,
        ease: "power3.out",
      });
    };

    window.addEventListener("mousemove", handleParallax);

    // ============
    // ELECTRIC PULSE GLOW
    // ============
    gsap.to(".pulse-glow", {
      boxShadow: "0 0 24px rgba(255,241,0,0.55)",
      repeat: -1,
      yoyo: true,
      duration: 1.6,
      ease: "sine.inOut",
    });

    // ============
    // SECTION REVEALS (scroll)
    // ============
    gsap.utils.toArray(".section-reveal").forEach((el) => {
      gsap.from(el as gsap.TweenTarget, {
        opacity: 0,
        y: 50,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el as gsap.DOMTarget,
          start: "top 85%",
        },
      });
    });

    // ============
    // BACKGROUND GRID MORPH (scroll)
    // ============
    gsap.to(".bg-grid", {
      scaleX: 1.05,
      scaleY: 0.96,
      scrollTrigger: {
        trigger: ".features-section",
        start: "top center",
        end: "bottom center",
        scrub: true,
      },
    });

    // ============
    // TEAM CARDS: FLOAT LOOP
    // ============
    gsap.utils.toArray(".team-card").forEach((card) => {
      gsap.to(card as gsap.TweenTarget, {
        y: "+=10",
        duration: gsap.utils.random(2, 3.5),
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });

    // ============
    // TEAM CARDS: 3D HOVER TILT
    // ============
    const handleTilt = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - (rect.left + rect.width / 2);
      const y = e.clientY - (rect.top + rect.height / 2);

      gsap.to(e.currentTarget, {
        rotationX: -y * 0.05,
        rotationY: x * 0.05,
        transformPerspective: 900,
        duration: 0.4,
      });
    };

    const resetTilt = (e) => {
      gsap.to(e.currentTarget, {
        rotationX: 0,
        rotationY: 0,
        duration: 0.6,
        ease: "power3.out",
      });
    };

    // ========== HEX HONEYCOMB MESH BACKGROUND ANIMATION ==========
    // Infinite slow drift of the honeycomb pattern
    gsap.to(".hex-grid", {
      backgroundPosition: "12em 12em",
      duration: 30,
      repeat: -1,
      ease: "none",
    });

    // Subtle breathing effect with gentle rotation
    gsap.to(".hex-grid", {
      opacity: 0.8,
      scale: 1.03,
      rotation: 3,
      duration: 8,
      yoyo: true,
      repeat: -1,
      ease: "power1.inOut",
    });

    // optional: depth parallax as user scrolls
    gsap.to(".hex-grid", {
      yPercent: 10,
      xPercent: -5,
      scrollTrigger: {
        trigger: ".hero-container",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });

    document.querySelectorAll(".team-card").forEach((card) => {
      card.addEventListener("mousemove", handleTilt);
      card.addEventListener("mouseleave", resetTilt);
    });

    // Cleanup on unmount
    return () => {
      window.removeEventListener("mousemove", handleParallax);
      document.querySelectorAll(".team-card").forEach((card) => {
        card.removeEventListener("mousemove", handleTilt);
        card.removeEventListener("mouseleave", resetTilt);
      });
    };
  }, []);

  const ecosystemApps = [
    {
      name: "iNEWS",
      description: "Creator Economy + USDx Bank",
      path: "/news",
      icon: Newspaper,
      metric: "AI POWERED",
      details: "Content monetization, market intelligence, premium subscriptions. Earn $0.01337 per unique view.",
    },
    {
      name: "iFUND",
      description: "Decentralized Fundraising Engine",
      path: "/launchpad",
      icon: Rocket,
      metric: "22 CRYPTOS",
      details: "Permissionless Kickstarter-style fundraising with multi-tier token pricing and iUSD settlements.",
    },
    {
      name: "iNOP",
      description: "Node Operators Protocol",
      path: "/inop",
      icon: Server,
      metric: "272 NODES",
      details: "P2P health monitoring, performance tracking, and automatic daily reward distribution via IGP.",
    },
    {
      name: "iHOST",
      description: "Crypto-Powered VPS Hosting",
      path: "/hosting",
      icon: Globe,
      metric: "LIVE NOW",
      details: "Automated VPS provisioning with instant deployment, root access, and USDx/ITC payments.",
    },
    {
      name: "iHUB",
      description: "Global Ambassador Network",
      path: "/hub",
      icon: Users,
      metric: "359+ MEMBERS",
      details: "IGP-based ranking system with weekly earnings distribution and 10% referral bonuses.",
    },
    {
      name: "iBake",
      description: "Yield Layer for ITC/wITC",
      path: "https://wallet.interchained.org/bake.html",
      icon: Coins,
      metric: "200% CAP",
      details: "Daily baking rewards with compound interest mechanics and transparent distribution.",
      external: true,
    },
    {
      name: "iBridge",
      description: "BSC Cross-Chain Bridge",
      path: "https://wallet.interchained.org/wrap.html",
      icon: Link2,
      metric: "ITC ↔ wITC",
      details: "Wrap ITC to wITC for BSC DeFi, trade on PancakeSwap, unwrap back to native chain.",
      external: true,
    },
    {
      name: "Elara",
      description: "Non-Custodial Power Wallet",
      path: "https://elarawallet.com",
      icon: Wallet,
      metric: "BTC + ITC",
      details: "Multi-asset wallet with PSBT signing, hardware wallet support, and built-in baking integration.",
      external: true,
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      <style jsx global>{`
        /* Honeycomb mesh background container */
        .hex-mesh-bg {
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at center,
            rgba(132, 204, 22, 0.03) 0%,
            rgba(0, 0, 0, 0.95) 100%
          );
          overflow: hidden;
          pointer-events: none;
        }

        /* The repeating honeycomb hexagon pattern */
        .hex-grid {
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background-image:
            radial-gradient(
              circle at 1.5em 1.5em,
              rgba(132, 204, 22, 0.08) 10%,
              transparent 11%
            ),
            radial-gradient(
              circle at 4.5em 3em,
              rgba(132, 204, 22, 0.05) 10%,
              transparent 11%
            ),
            radial-gradient(
              circle at 1.5em 4.5em,
              rgba(132, 204, 22, 0.05) 10%,
              transparent 11%
            );
          background-size: 6em 6.9em;
          background-position: 0 0;
          transform-style: preserve-3d;
          will-change: transform, opacity;
          filter: brightness(1.2) saturate(1.1);
          opacity: 0.6;
        }

        @keyframes planetRotate {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes glow {
          0%,
          100% {
            box-shadow:
              0 0 60px rgba(132, 204, 22, 0.4),
              0 0 120px rgba(132, 204, 22, 0.2),
              inset -40px -40px 120px rgba(0, 0, 0, 0.7),
              inset 30px 30px 80px rgba(132, 204, 22, 0.15);
          }
          50% {
            box-shadow:
              0 0 80px rgba(132, 204, 22, 0.6),
              0 0 160px rgba(132, 204, 22, 0.3),
              inset -40px -40px 120px rgba(0, 0, 0, 0.7),
              inset 30px 30px 80px rgba(132, 204, 22, 0.15);
          }
        }
        @keyframes atmosphereRotate {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(-360deg);
          }
        }
        @keyframes floatBlock1 {
          0% {
            transform: translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)
              rotateZ(0deg);
          }
          25% {
            transform: translate3d(100px, -80px, 50px) rotateX(90deg)
              rotateY(45deg) rotateZ(15deg);
          }
          50% {
            transform: translate3d(-50px, 60px, -30px) rotateX(180deg)
              rotateY(90deg) rotateZ(30deg);
          }
          75% {
            transform: translate3d(-120px, -40px, 80px) rotateX(270deg)
              rotateY(135deg) rotateZ(45deg);
          }
          100% {
            transform: translate3d(0, 0, 0) rotateX(360deg) rotateY(180deg)
              rotateZ(60deg);
          }
        }
        @keyframes floatBlock2 {
          0% {
            transform: translate3d(0, 0, 0) rotateX(45deg) rotateY(45deg)
              rotateZ(45deg);
          }
          25% {
            transform: translate3d(-90px, 70px, -60px) rotateX(135deg)
              rotateY(90deg) rotateZ(60deg);
          }
          50% {
            transform: translate3d(80px, -90px, 40px) rotateX(225deg)
              rotateY(135deg) rotateZ(75deg);
          }
          75% {
            transform: translate3d(60px, 50px, -80px) rotateX(315deg)
              rotateY(180deg) rotateZ(90deg);
          }
          100% {
            transform: translate3d(0, 0, 0) rotateX(405deg) rotateY(225deg)
              rotateZ(105deg);
          }
        }
        @keyframes floatBlock3 {
          0% {
            transform: translate3d(0, 0, 0) rotateX(90deg) rotateY(0deg)
              rotateZ(90deg);
          }
          33% {
            transform: translate3d(110px, 85px, 70px) rotateX(180deg)
              rotateY(60deg) rotateZ(120deg);
          }
          66% {
            transform: translate3d(-100px, -70px, -50px) rotateX(270deg)
              rotateY(120deg) rotateZ(150deg);
          }
          100% {
            transform: translate3d(0, 0, 0) rotateX(450deg) rotateY(180deg)
              rotateZ(180deg);
          }
        }
        @keyframes floatBlock4 {
          0% {
            transform: translate3d(0, 0, 0) rotateX(30deg) rotateY(60deg)
              rotateZ(30deg);
          }
          40% {
            transform: translate3d(-70px, -100px, 90px) rotateX(120deg)
              rotateY(150deg) rotateZ(60deg);
          }
          80% {
            transform: translate3d(130px, 40px, -70px) rotateX(210deg)
              rotateY(240deg) rotateZ(90deg);
          }
          100% {
            transform: translate3d(0, 0, 0) rotateX(390deg) rotateY(420deg)
              rotateZ(120deg);
          }
        }
        @keyframes floatBlock5 {
          0% {
            transform: translate3d(0, 0, 0) rotateX(60deg) rotateY(90deg)
              rotateZ(0deg);
          }
          30% {
            transform: translate3d(95px, -60px, -85px) rotateX(150deg)
              rotateY(180deg) rotateZ(45deg);
          }
          70% {
            transform: translate3d(-85px, 95px, 60px) rotateX(240deg)
              rotateY(270deg) rotateZ(90deg);
          }
          100% {
            transform: translate3d(0, 0, 0) rotateX(420deg) rotateY(450deg)
              rotateZ(135deg);
          }
        }
      `}</style>

      {/* HONEYCOMB MESH BACKGROUND - Full Page */}
      <div className="hex-mesh-bg" style={{ zIndex: -20 }}>
        <div className="hex-grid"></div>
      </div>

      {/* HERO SECTION - Multi-Planetary Experience */}
      <section
        className="relative min-h-screen flex items-center px-6 md:px-12 overflow-hidden"
        style={{ perspective: "2000px" }}
      >
        <div className="bg-grid absolute inset-0 -z-10 pointer-events-none"></div>

        <MultiPlanetaryScene />

        {/* Left Content - Over Planets */}
        <div
          className="hero-container relative z-20 max-w-2xl"
          style={{ zIndex: 9999 }}
        >
          <div className="hero-glow pulse-glow absolute inset-0 pointer-events-none"></div>

          <div className="text-xs font-mono text-green-400 mb-4 tracking-widest">
            INTERCHAINED ECOSYSTEM
          </div>

          <h1 className="hero-title">
            {"Interchained Accelerates the Future...".split("").map((ch, i) => (
              <span key={i}>{ch}</span>
            ))}
          </h1>

          <p className="hero-sub text-gray-400 mb-8">
            Building the infrastructure for a multi-monetary future
          </p>

          <p
            className="text-lg text-gray-400 mb-8 max-w-xl font-light"
            style={{ color: "#fff" }}
          >
            Interchained was founded on a simple conviction: humanity’s future
            becomes far more exciting the moment we choose to explore the
            financial universe.
          </p>

          <button
            onClick={() => router.push("/news")}
            className="group px-8 py-3 border border-white hover:bg-white hover:text-black transition-all duration-200 flex items-center gap-2 font-mono text-sm"
          >
            EXPLORE
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* INOP-Style Animated Honeycomb Background for Content Sections */}
      <div style={{ position: "relative" }}>
        <AnimatedPatternBackground />

        {/* AI ORACLE CHATBOX - Interactive Story */}
        <section
          style={{
            background: "transparent",
            padding: "4rem 1.5rem",
            position: "relative",
            zIndex: 1,
          }}
        >
          <AboutOracleChat />
        </section>

        {/* BLOOMBERG TERMINAL 3.0 - Rest of Page */}
        <div style={{ borderTop: "1px solid rgba(132, 204, 22, 0.2)" }} />

        {/* THE VISION - Mission Statement */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
            padding: "6rem 1.5rem",
          }}
        >
          <div
            style={{ maxWidth: "900px", margin: "0 auto", textAlign: "center" }}
          >
            <div
              style={{
                fontSize: "0.75rem",
                fontFamily: "monospace",
                color: "#84cc16",
                letterSpacing: "0.2em",
                marginBottom: "2rem",
              }}
            >
              THE MISSION
            </div>
            <h2
              style={{
                fontSize: "clamp(2rem, 5vw, 3rem)",
                fontWeight: "900",
                lineHeight: "1.1",
                marginBottom: "2rem",
                color: "#fff",
              }}
            >
              Building the infrastructure for a{" "}
              <span style={{ color: "#84cc16" }}>multi-monetary future</span>
            </h2>
            <p
              style={{
                fontSize: "1.25rem",
                color: "#9ca3af",
                lineHeight: "1.8",
                marginBottom: "1rem",
              }}
            >
              For 10 years, Interchained has been building blockchain technology
              innovation. We're not just building applications — we're creating
              an entire ecosystem where decentralized technology meets
              real-world utility.
            </p>
            <p
              style={{
                fontSize: "1.125rem",
                color: "#6b7280",
                lineHeight: "1.8",
              }}
            >
              From AI-powered content creation to node infrastructure, from
              cryptocurrency trading to decentralized hosting — every piece
              connects to form a vision of humanity's expansion into the stars.
            </p>
          </div>
        </section>

        {/* THE JOURNEY - 10 Years of Excellence */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                A DECADE OF INNOVATION
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "2rem",
              }}
            >
              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "2rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "3rem",
                    fontWeight: "900",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "1rem",
                  }}
                >
                  10+
                </div>
                <div
                  style={{
                    fontSize: "0.875rem",
                    fontFamily: "monospace",
                    color: "#9ca3af",
                    marginBottom: "0.5rem",
                  }}
                >
                  YEARS
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Over a decade of continuous blockchain development, surviving
                  bear markets, building through bull runs, and never stopping
                  innovation.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "2rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "3rem",
                    fontWeight: "900",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "1rem",
                  }}
                >
                  272
                </div>
                <div
                  style={{
                    fontSize: "0.875rem",
                    fontFamily: "monospace",
                    color: "#9ca3af",
                    marginBottom: "0.5rem",
                  }}
                >
                  ACTIVE NODES
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  A global network of blockchain nodes ensuring
                  decentralization, security, and 99.9% uptime across the
                  Interchained ecosystem.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "2rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "3rem",
                    fontWeight: "900",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "1rem",
                  }}
                >
                  198
                </div>
                <div
                  style={{
                    fontSize: "0.875rem",
                    fontFamily: "monospace",
                    color: "#9ca3af",
                    marginBottom: "0.5rem",
                  }}
                >
                  GLOBAL AMBASSADORS
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  A worldwide community of passionate advocates spreading the
                  vision of decentralized infrastructure and blockchain
                  innovation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* AI-POWERED INNOVATION */}
        <section
          style={{
            background: "linear-gradient(to bottom, #000, #0a1402)",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                AI-POWERED ECOSYSTEM
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: "1.5rem",
                marginBottom: "3rem",
              }}
            >
              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "2rem",
                  background: "rgba(0, 0, 0, 0.5)",
                }}
              >
                <h3
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "1rem",
                  }}
                >
                  Oracle AI{" "}
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#84cc16",
                      marginLeft: "0.5rem",
                    }}
                  >
                    GOOGLE GEMINI 2.0 FLASH
                  </span>
                </h3>
                <p
                  style={{
                    fontSize: "1rem",
                    color: "#9ca3af",
                    lineHeight: "1.8",
                    marginBottom: "1rem",
                  }}
                >
                  Your context-aware AI assistant powered by Google's
                  cutting-edge Gemini 2.0 Flash model. Oracle AI understands the
                  entire Interchained ecosystem — from market data to technical
                  documentation — providing instant, intelligent responses to
                  any query.
                </p>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                  }}
                >
                  ✓ Hybrid knowledge architecture • Real-time market
                  intelligence • Premium unlimited queries
                </div>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "2rem",
                  background: "rgba(0, 0, 0, 0.5)",
                }}
              >
                <h3
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "1rem",
                  }}
                >
                  Guardian AI{" "}
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#84cc16",
                      marginLeft: "0.5rem",
                    }}
                  >
                    CONTENT GENERATION
                  </span>
                </h3>
                <p
                  style={{
                    fontSize: "1rem",
                    color: "#9ca3af",
                    lineHeight: "1.8",
                    marginBottom: "1rem",
                  }}
                >
                  Professional multi-paragraph content generation for the iNEWS
                  blog platform. Guardian AI produces SEO-optimized articles,
                  intelligent comments, and engaging narratives — all while
                  understanding the nuances of cryptocurrency markets and
                  blockchain technology.
                </p>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                  }}
                >
                  ✓ Premium: 5 AI generated posts/day • SEO-optimized •
                  Intelligent content generation • Real-time market analysis
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* THE ECOSYSTEM - All Applications */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                PRODUCTION ECOSYSTEM
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
                gap: "1.5rem",
              }}
            >
              {ecosystemApps.map((app, i) => (
                <div
                  key={i}
                  onClick={() => {
                    if ((app as any).external) {
                      window.open(app.path, "_blank");
                    } else {
                      router.push(app.path);
                    }
                  }}
                  style={{
                    position: "relative",
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    background: "#000",
                    padding: "1.5rem",
                    cursor: "pointer",
                    transition: "all 0.3s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "#84cc16";
                    e.currentTarget.style.backgroundColor =
                      "rgba(77, 124, 15, 0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor =
                      "rgba(132, 204, 22, 0.3)";
                    e.currentTarget.style.backgroundColor = "#000";
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "0.5rem",
                      right: "0.5rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    {(app as any).external && (
                      <ExternalLink
                        style={{
                          width: "0.75rem",
                          height: "0.75rem",
                          color: "rgba(132, 204, 22, 0.5)",
                        }}
                      />
                    )}
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontFamily: "monospace",
                        color: "rgba(132, 204, 22, 0.5)",
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <app.icon
                    style={{
                      width: "2rem",
                      height: "2rem",
                      color: "#84cc16",
                      marginBottom: "1rem",
                    }}
                  />

                  <h3
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "700",
                      fontFamily: "monospace",
                      color: "#fff",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {app.name}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "#84cc16",
                      marginBottom: "0.75rem",
                      fontFamily: "monospace",
                    }}
                  >
                    {app.description}
                  </p>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "#6b7280",
                      marginBottom: "1rem",
                      lineHeight: "1.5",
                    }}
                  >
                    {(app as any).details}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderTop: "1px solid rgba(132, 204, 22, 0.2)",
                      paddingTop: "0.75rem",
                      marginTop: "auto",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontFamily: "monospace",
                        color: "#84cc16",
                      }}
                    >
                      {app.metric}
                    </span>
                    <ChevronRight
                      style={{
                        width: "1rem",
                        height: "1rem",
                        color: "#6b7280",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRODUCTION INTEGRATIONS - Real Services */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                PRODUCTION INTEGRATIONS
              </h2>
            </div>

            <div style={{ marginBottom: "3rem" }}>
              <h3
                style={{
                  fontSize: "1.75rem",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "1rem",
                }}
              >
                Real Infrastructure,{" "}
                <span style={{ color: "#84cc16" }}>Real Impact</span>
              </h3>
              <p
                style={{
                  fontSize: "1.125rem",
                  color: "#9ca3af",
                  lineHeight: "1.8",
                  maxWidth: "800px",
                }}
              >
                Our ecosystem runs on battle-tested infrastructure with
                production-grade integrations. From cryptocurrency payments to
                cloud hosting, from AI models to blockchain nodes — everything
                is live, tested, and ready for the world.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "1.5rem",
              }}
            >
              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  NowPayments
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  CRYPTO PAYMENTS
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Seamless cryptocurrency payment processing for subscriptions,
                  deposits, and transactions across the ecosystem.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  DigitalOcean
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  CLOUD HOSTING
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Automated VPS provisioning for iHOST platform with real-time
                  deployment and management capabilities.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  Google Gemini
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  AI INTELLIGENCE
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Gemini 2.0 Flash powers our Oracle AI and Guardian AI systems
                  with cutting-edge language understanding.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  Redis
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  DATA LAYER
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  High-performance in-memory database for real-time operations,
                  atomic transactions, and instant data access.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  PostgreSQL
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  PERSISTENT STORAGE
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Reliable relational database for critical data persistence
                  with full ACID compliance and rollback support.
                </p>
              </div>

              <div
                style={{
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                  padding: "1.5rem",
                  background: "#000",
                }}
              >
                <div
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  WebSockets
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "monospace",
                    color: "#84cc16",
                    marginBottom: "0.75rem",
                  }}
                >
                  REAL-TIME
                </div>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    lineHeight: "1.6",
                  }}
                >
                  Live market data feeds, chat systems, and instant updates
                  across all applications without page refreshes.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TOKEN ECOSYSTEM */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                TOKEN ECOSYSTEM
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1.5rem",
              }}
            >
              {[
                {
                  symbol: "ITC",
                  name: "Layer-1 Currency",
                  status: "ACTIVE",
                  years: "10+ YEARS",
                  description:
                    "The original Interchained cryptocurrency. 1.1M supply, 0.103 ITC tail emission, Yespower PoW, ~30s blocks. Powers fees, governance, and rewards.",
                },
                {
                  symbol: "wITC",
                  name: "Wrapped ITC on BSC",
                  status: "BRIDGE",
                  years: "CROSS-CHAIN",
                  description:
                    "1:1 backed by ITC, tradable on PancakeSwap. Enables DeFi participation and broader liquidity access via iBridge.",
                },
                {
                  symbol: "USDx",
                  name: "Creator Economy Token",
                  status: "STABLE",
                  years: "LIVE",
                  description:
                    "Platform currency (1 USDx ≈ $1 USD). Earn from content, spend on subscriptions, hosting, withdrawals. Deposit via 22 cryptocurrencies.",
                },
                {
                  symbol: "iUSD",
                  name: "Fundraising Token",
                  status: "iFUND",
                  years: "SEPARATE",
                  description:
                    "Exclusive to iFUND LaunchPad. Minted only through verified payment invoices. 1:1 USD equivalence. Not tradable or swappable with USDx.",
                },
                {
                  symbol: "IGP",
                  name: "Governance Points",
                  status: "GOVERNANCE",
                  years: "WEEKLY",
                  description:
                    "Merit-based governance token. Earned through contribution, not speculation. PBST Monday payouts in ITC. Staked IGP preserves governance weight.",
                },
              ].map((token, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    padding: "2rem",
                    background: "#000",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "start",
                      justifyContent: "space-between",
                      marginBottom: "1rem",
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontSize: "2rem",
                          fontWeight: "700",
                          fontFamily: "monospace",
                          color: "#84cc16",
                          marginBottom: "0.25rem",
                        }}
                      >
                        {token.symbol}
                      </h3>
                      <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>
                        {token.name}
                      </p>
                    </div>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontFamily: "monospace",
                        color: "#84cc16",
                        border: "1px solid rgba(132, 204, 22, 0.3)",
                        padding: "0.25rem 0.75rem",
                      }}
                    >
                      {token.status}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "#9ca3af",
                      lineHeight: "1.6",
                      marginBottom: "1rem",
                    }}
                  >
                    {token.description}
                  </p>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontFamily: "monospace",
                      color: "#6b7280",
                    }}
                  >
                    HISTORY: {token.years}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ITC LAYER-1 BLOCKCHAIN */}
        <section
          style={{
            background: "linear-gradient(to bottom, #000, #050805)",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Cpu
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                ITC LAYER-1 BLOCKCHAIN
              </h2>
            </div>

            <div style={{ marginBottom: "3rem" }}>
              <h3
                style={{
                  fontSize: "1.75rem",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "1rem",
                }}
              >
                Bitcoin-Class Foundation,{" "}
                <span style={{ color: "#84cc16" }}>Next-Gen Engineering</span>
              </h3>
              <p
                style={{
                  fontSize: "1.125rem",
                  color: "#9ca3af",
                  lineHeight: "1.8",
                  maxWidth: "800px",
                }}
              >
                ITC is built on a modernized Bitcoin-Core foundation with SegWit, 
                Versionbits, and PSBT support. Designed for long-term sustainability, 
                fairness, and real-world reliability.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "1.5rem",
                marginBottom: "2rem",
              }}
            >
              {[
                { label: "Algorithm", value: "Yespower", detail: "CPU-friendly, ASIC-resistant" },
                { label: "Block Time", value: "~30 sec", detail: "Fast confirmations" },
                { label: "Main Supply", value: "1.1M ITC", detail: "Scarce capped emission" },
                { label: "Tail Emission", value: "0.103 ITC", detail: "Per block, perpetual security" },
                { label: "Difficulty", value: "DGW-Nova", detail: "Stable, manipulation-resistant" },
                { label: "Cross-Chain", value: "wITC", detail: "Binance Smart Chain" },
              ].map((spec, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    padding: "1.25rem",
                    background: "#000",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontFamily: "monospace",
                      color: "#6b7280",
                      marginBottom: "0.5rem",
                    }}
                  >
                    {spec.label}
                  </div>
                  <div
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "700",
                      fontFamily: "monospace",
                      color: "#84cc16",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {spec.value}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#9ca3af",
                    }}
                  >
                    {spec.detail}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                border: "1px solid rgba(132, 204, 22, 0.3)",
                background: "#000",
                padding: "1.5rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                }}
              >
                <GitBranch
                  style={{
                    width: "1.25rem",
                    height: "1.25rem",
                    color: "#84cc16",
                  }}
                />
                <h4
                  style={{
                    fontSize: "1rem",
                    fontWeight: "700",
                    fontFamily: "monospace",
                    color: "#fff",
                  }}
                >
                  ITSL — Interchained Token Subsystem Layer
                </h4>
              </div>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "#9ca3af",
                  lineHeight: "1.6",
                  marginBottom: "1rem",
                }}
              >
                Native, Bitcoin-compatible token functionality directly in the protocol. 
                First-class tokens validated alongside regular transactions with deterministic 
                signatures portable across implementations.
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                {["CREATE", "TRANSFER", "APPROVE", "TRANSFERFROM", "BURN", "MINT"].map((op) => (
                  <span
                    key={op}
                    style={{
                      fontSize: "0.65rem",
                      fontFamily: "monospace",
                      color: "#84cc16",
                      border: "1px solid rgba(132, 204, 22, 0.3)",
                      padding: "0.25rem 0.5rem",
                      background: "rgba(132, 204, 22, 0.05)",
                    }}
                  >
                    {op}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 10-YEAR ROADMAP */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Calendar
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                10-YEAR ROADMAP (2025–2035)
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1.5rem",
              }}
            >
              {[
                {
                  phase: "YEARS 1–2",
                  title: "Foundation",
                  period: "2025–2026",
                  items: [
                    "ITC L1 stable and operational",
                    "Elara Wallet V2 with full feature set",
                    "iNEWS creator monetization live",
                    "iFUND LaunchPad launched",
                    "iNOP node rewards active",
                    "IGP governance protocol deployed",
                  ],
                },
                {
                  phase: "YEARS 3–4",
                  title: "Adoption",
                  period: "2027–2028",
                  items: [
                    "1 million creator accounts",
                    "5,000 fundraising campaigns completed",
                    "100M+ USDx issued",
                    "iHOST powering 5,000+ websites",
                    "3,000 nodes globally",
                    "wIGP bridge launched",
                  ],
                },
                {
                  phase: "YEARS 5–6",
                  title: "Expansion",
                  period: "2029–2030",
                  items: [
                    "Lightning Network support",
                    "Elara Desktop application",
                    "DAO governance fully operational",
                    "New bridge integrations",
                    "iNEWS on-chain content registry",
                    "Enterprise iHOST deployments",
                  ],
                },
                {
                  phase: "YEARS 7–8",
                  title: "Sovereign Infrastructure",
                  period: "2031–2032",
                  items: [
                    "Decentralized CDN",
                    "AI compute cluster",
                    "GPU marketplace",
                    "Smart-contract sidechain",
                    "Institutional staking framework",
                  ],
                },
                {
                  phase: "YEARS 9–10",
                  title: "Digital Nation",
                  period: "2033–2035",
                  items: [
                    "Autonomous self-governing economy",
                    "100,000+ active contributors",
                    "Multi-billion dollar valuation",
                    "Community-owned treasury",
                    "iHUB chapters in 20+ countries",
                  ],
                },
              ].map((phase, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    padding: "1.5rem",
                    background: "#000",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "1rem",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.65rem",
                        fontFamily: "monospace",
                        color: "#84cc16",
                        border: "1px solid rgba(132, 204, 22, 0.3)",
                        padding: "0.25rem 0.5rem",
                      }}
                    >
                      {phase.phase}
                    </span>
                    <span
                      style={{
                        fontSize: "0.65rem",
                        fontFamily: "monospace",
                        color: "#6b7280",
                      }}
                    >
                      {phase.period}
                    </span>
                  </div>
                  <h3
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: "700",
                      color: "#fff",
                      marginBottom: "1rem",
                    }}
                  >
                    {phase.title}
                  </h3>
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: 0,
                    }}
                  >
                    {phase.items.map((item, j) => (
                      <li
                        key={j}
                        style={{
                          fontSize: "0.8rem",
                          color: "#9ca3af",
                          marginBottom: "0.5rem",
                          paddingLeft: "1rem",
                          position: "relative",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            left: 0,
                            color: "#84cc16",
                          }}
                        >
                          ›
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REVENUE MODEL */}
        <section
          style={{
            background: "linear-gradient(to bottom, #050805, #000)",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <TrendingUp
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                REVENUE MODEL
              </h2>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3
                style={{
                  fontSize: "1.75rem",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "1rem",
                }}
              >
                Real Revenue,{" "}
                <span style={{ color: "#84cc16" }}>From Day One</span>
              </h3>
              <p
                style={{
                  fontSize: "1.125rem",
                  color: "#9ca3af",
                  lineHeight: "1.8",
                  maxWidth: "800px",
                }}
              >
                Not speculative tokenomics. Interchained earns from multiple 
                production-ready revenue streams across the ecosystem.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "1rem",
              }}
            >
              {[
                { source: "iFUND", rate: "3%", type: "Contribution Fee" },
                { source: "iFUND", rate: "15%", type: "Redemption Fee" },
                { source: "iNEWS", rate: "$3.99/mo", type: "Premium Subscription" },
                { source: "iNEWS", rate: "$19.99/yr", type: "Annual Premium" },
                { source: "iHOST", rate: "Monthly", type: "VPS Subscriptions" },
                { source: "OTC", rate: "Spread", type: "USDx/ITC Conversions" },
              ].map((rev, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    padding: "1rem",
                    background: "#000",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.65rem",
                      fontFamily: "monospace",
                      color: "#6b7280",
                      marginBottom: "0.5rem",
                    }}
                  >
                    {rev.source}
                  </div>
                  <div
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: "700",
                      fontFamily: "monospace",
                      color: "#84cc16",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {rev.rate}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#9ca3af",
                    }}
                  >
                    {rev.type}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ECONOMIC LOOP - Chain of Value */}
        <section
          style={{
            background: "linear-gradient(to bottom, #000, #050a02)",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "3rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                THE CHAIN OF VALUE
              </h2>
            </div>

            <div style={{ marginBottom: "3rem" }}>
              <h3
                style={{
                  fontSize: "1.75rem",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "1rem",
                }}
              >
                Circular Economy,{" "}
                <span style={{ color: "#84cc16" }}>Not Isolated Apps</span>
              </h3>
              <p
                style={{
                  fontSize: "1.125rem",
                  color: "#9ca3af",
                  lineHeight: "1.8",
                  maxWidth: "800px",
                }}
              >
                Value flows continuously through Interchained. Every product feeds
                into the next, creating a self-sustaining digital economy where
                creators, founders, operators, and communities all benefit.
              </p>
            </div>

            <div
              style={{
                border: "1px solid rgba(132, 204, 22, 0.3)",
                background: "#000",
                padding: "2rem",
                fontFamily: "monospace",
                fontSize: "0.875rem",
                lineHeight: "2",
              }}
            >
              <div style={{ color: "#6b7280", marginBottom: "1rem" }}>
                {"// INTERCHAINED ECONOMIC LOOP"}
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>1.</span>{" "}
                <span style={{ color: "#fff" }}>Creators</span>{" "}
                <span style={{ color: "#6b7280" }}>→ earn</span>{" "}
                <span style={{ color: "#84cc16" }}>USDx</span>{" "}
                <span style={{ color: "#6b7280" }}>via</span>{" "}
                <span style={{ color: "#fff" }}>iNEWS</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>2.</span>{" "}
                <span style={{ color: "#fff" }}>Founders</span>{" "}
                <span style={{ color: "#6b7280" }}>→ raise capital via</span>{" "}
                <span style={{ color: "#fff" }}>iFUND</span>{" "}
                <span style={{ color: "#6b7280" }}>in</span>{" "}
                <span style={{ color: "#84cc16" }}>iUSD</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>3.</span>{" "}
                <span style={{ color: "#fff" }}>Contributors</span>{" "}
                <span style={{ color: "#6b7280" }}>→ deposit 22 cryptos →</span>{" "}
                <span style={{ color: "#84cc16" }}>iUSD</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>4.</span>{" "}
                <span style={{ color: "#fff" }}>Projects</span>{" "}
                <span style={{ color: "#6b7280" }}>→ spend on</span>{" "}
                <span style={{ color: "#fff" }}>iHOST</span>{" "}
                <span style={{ color: "#6b7280" }}>(hosting/compute)</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>5.</span>{" "}
                <span style={{ color: "#fff" }}>All fees</span>{" "}
                <span style={{ color: "#6b7280" }}>→ settle in</span>{" "}
                <span style={{ color: "#84cc16" }}>ITC</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>6.</span>{" "}
                <span style={{ color: "#fff" }}>Operators</span>{" "}
                <span style={{ color: "#6b7280" }}>→ run nodes via</span>{" "}
                <span style={{ color: "#fff" }}>iNOP</span>{" "}
                <span style={{ color: "#6b7280" }}>→ earn</span>{" "}
                <span style={{ color: "#84cc16" }}>IGP</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>7.</span>{" "}
                <span style={{ color: "#fff" }}>Holders</span>{" "}
                <span style={{ color: "#6b7280" }}>→ stake on</span>{" "}
                <span style={{ color: "#fff" }}>iBake</span>{" "}
                <span style={{ color: "#6b7280" }}>→ earn yield</span>
              </div>
              <div>
                <span style={{ color: "#84cc16" }}>8.</span>{" "}
                <span style={{ color: "#fff" }}>Ambassadors</span>{" "}
                <span style={{ color: "#6b7280" }}>→ grow network via</span>{" "}
                <span style={{ color: "#fff" }}>iHUB</span>{" "}
                <span style={{ color: "#6b7280" }}>→ referral bonuses</span>
              </div>
              <div style={{ color: "#6b7280", marginTop: "1rem" }}>
                {"// → LOOP CONTINUES"}
              </div>
            </div>

            <div
              style={{
                marginTop: "2rem",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "1rem",
              }}
            >
              {[
                { label: "ACTIVE USERS", value: "275+" },
                { label: "AMBASSADORS", value: "359" },
                { label: "USDx VOLUME", value: "$50K+" },
                { label: "SUPPORTED CRYPTOS", value: "22" },
                { label: "EXCHANGES", value: "65+" },
              ].map((stat, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid rgba(132, 204, 22, 0.3)",
                    padding: "1rem",
                    background: "#000",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "700",
                      fontFamily: "monospace",
                      color: "#84cc16",
                    }}
                  >
                    {stat.value}
                  </div>
                  <div
                    style={{
                      fontSize: "0.65rem",
                      fontFamily: "monospace",
                      color: "#6b7280",
                      letterSpacing: "0.1em",
                    }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team Section - Bloomberg Data Grid */}
        <section
          style={{
            background: "#000",
            borderBottom: "1px solid rgba(132, 204, 22, 0.2)",
          }}
        >
          <div
            style={{
              maxWidth: "1280px",
              margin: "0 auto",
              padding: "4rem 1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "2rem",
              }}
            >
              <Activity
                style={{
                  width: "1.25rem",
                  height: "1.25rem",
                  color: "#84cc16",
                }}
              />
              <h2
                style={{
                  fontSize: "0.875rem",
                  fontFamily: "monospace",
                  color: "#84cc16",
                  letterSpacing: "0.1em",
                }}
              >
                GLOBAL AMBASSADOR NETWORK
              </h2>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: "0.75rem",
                  fontFamily: "monospace",
                  color: "#6b7280",
                }}
              >
                198 MEMBERS
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
                gap: "0.5rem",
              }}
            >
              {teamMembers.map((member, i) => (
                <a
                  key={i}
                  href={member.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    position: "relative",
                    border: "1px solid rgba(132, 204, 22, 0.2)",
                    background: "#000",
                    overflow: "hidden",
                    display: "block",
                    transition: "all 0.3s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "#84cc16";
                    e.currentTarget.style.backgroundColor =
                      "rgba(77, 124, 15, 0.1)";
                    const img = e.currentTarget.querySelector(
                      "img",
                    ) as HTMLImageElement;
                    if (img) img.style.filter = "grayscale(0%)";
                    const overlay = e.currentTarget.querySelector(
                      "div:last-child",
                    ) as HTMLDivElement;
                    if (overlay) overlay.style.opacity = "1";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor =
                      "rgba(132, 204, 22, 0.2)";
                    e.currentTarget.style.backgroundColor = "#000";
                    const img = e.currentTarget.querySelector(
                      "img",
                    ) as HTMLImageElement;
                    if (img) img.style.filter = "grayscale(100%)";
                    const overlay = e.currentTarget.querySelector(
                      "div:last-child",
                    ) as HTMLDivElement;
                    if (overlay) overlay.style.opacity = "0";
                  }}
                >
                  <div style={{ aspectRatio: "1", overflow: "hidden" }}>
                    <img
                      src={member.image}
                      alt={member.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        filter: "grayscale(100%)",
                        transition: "filter 0.3s",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      background:
                        "linear-gradient(to top, #000, rgba(0,0,0,0.8) 50%, transparent)",
                      padding: "0.25rem",
                      opacity: 0,
                      transition: "opacity 0.3s",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "8px",
                        fontFamily: "monospace",
                        color: "#84cc16",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      @{member.username}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* FOOTER */}
      <footer
        style={{
          background: "#000",
          borderTop: "1px solid rgba(132, 204, 22, 0.2)",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "2rem 1.5rem",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div
              style={{
                fontSize: "0.75rem",
                fontFamily: "monospace",
                color: "#6b7280",
              }}
            >
              © {new Date().getFullYear()} INTERCHAINED • ALL SYSTEMS
              OPERATIONAL
            </div>
            <div
              style={{
                display: "flex",
                gap: "1.5rem",
                fontSize: "0.75rem",
                fontFamily: "monospace",
              }}
            >
              <a
                href="/inop"
                style={{
                  color: "#9ca3af",
                  textDecoration: "none",
                  transition: "color 0.3s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#84cc16")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                INOP
              </a>
              <a
                href="/news"
                style={{
                  color: "#9ca3af",
                  textDecoration: "none",
                  transition: "color 0.3s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#84cc16")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                iNEWS
              </a>
              <a
                href="/hosting"
                style={{
                  color: "#9ca3af",
                  textDecoration: "none",
                  transition: "color 0.3s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#84cc16")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                iHOST
              </a>
              <a
                href="/hub"
                style={{
                  color: "#9ca3af",
                  textDecoration: "none",
                  transition: "color 0.3s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#84cc16")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                iHUB
              </a>
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                fontFamily: "monospace",
                color: "#84cc16",
              }}
            >
              NETWORK STATUS: <span style={{ color: "#fff" }}>ONLINE</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
