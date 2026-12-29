import { roman } from '../../../core/roman.ts';

/**
 * The ideas in a question, whatever words and spelling it comes in. Hindi and Marathi are spelled in English letters first, and every
 * word is then folded to how it sounds, so "क्रेडिट", "kredit" and "credit" are one word and one list serves them all.
 */

/** A phrase is joined by "_", and "*" stands for any ending. English, Hinglish, Hindi and Marathi as they are said, and what the microphone makes of them. */
const WORDS: Record<string, string> = {
  // Things
  card: 'card cards kard credit_card creditcard',
  loan: 'loan loans lone karz karza karj karja karjache udhaar udhar udhari debt debts lender borrowing rin personal_loan home_loan car_loan education_loan gold_loan',
  emi: 'emi emis kist kisht kisht* kiste hapta hapte hafta_bharna haptyache instalment* installment* ee_em_aai i_m_i',
  upi: 'upi you_pi gpay google_pay phonepe phone_pe paytm bhim',
  account: 'account accounts khata khate khaate khatyat khatya* acount',
  bank: 'bank banks banke banket bankene baink bank_wale',
  atm: 'atm cash_machine',
  pin: 'pin upi_pin mpin',
  otp: 'otp one_time_password o_t_p otipi',
  cvv: 'cvv card_number',
  qr: 'qr qr_code scanner barcode',
  scan: 'scan scanned scanning',
  sim: 'sim simcard network_gone network_chala no_network no_signal signal_gone',
  fd: 'fd fds fixed_deposit fixed_deposits term_deposit efdi f_d',
  rd: 'rd recurring_deposit recurring aardi',
  savingsaccount: 'savings_account saving_account bachat_khata savings_khata',
  ppf: 'ppf public_provident pipiyef',
  nps: 'nps pension_scheme national_pension enpiyes',
  epf: 'epf pf provident_fund epfo pf_ka p_f piyef',
  sip: 'sip sips systematic_investment',
  mf: 'mutual_fund mutual_funds mutual index_fund index_funds equity_fund mutual_phand',
  shares: 'share_market shares stocks stock_market equity',
  gold: 'gold sona sone sonya* sonyat sonyache',
  tax: 'tax taxes income_tax itr kar_bharna aaykar aykar',
  tds: 'tds tax_deducted tidiyes',
  hra: 'hra house_rent_allowance rent_receipt echaaraye',
  regime: 'regime regimes new_regime old_regime tax_slab_which nayi_vyavastha purani_vyavastha rijim rejim',
  deduction: 'deduction deductions 80c 80d atc 80_c 80_d section_80 exemption exemptions',
  insurance: 'insurance insurence insuranse bima beema vima vimyache policy policies polisi mediclaim life_cover',
  healthinsurance: 'health_insurance health_policy health_cover mediclaim swasthya_bima arogya_vima health_bima medical_insurance hospital_insurance medical_policy medical_bima health_vima aarogya_vima',
  lifeinsurance: 'life_insurance lic endowment jeevan_bima jivan_vima money_back_policy ulip savings_policy whole_life life_cover jeevan_bima_policy',
  terminsurance: 'term_insurance term_plan term_policy term_cover term_life term_wala',
  waitingperiod: 'waiting_period pre_existing',
  cashless: 'cashless',
  subscription: 'subscription subscriptions sabskripshan netflix_wala membership memberships',
  autopay: 'autopay auto_pay auto_debit autodebit auto_payment mandate mandates e_mandate standing_instruction apne_aap_paise apne_aap_kat* aapoaap_kap* automatic_payment auto_payments nach ecs',
  trial: 'free_trial trial trial_period',
  parcel: 'parcel courier customs',
  wedding: 'wedding shaadi shadi lagna lagnasathi lagnacha marriage vivah vivaah byah shaadiyon',
  festival: 'festival festivals diwali deewali dipawali eid holi navratri rakhi ganpati ganesh durga_puja pongal christmas tyohar tyohaar tyohaaron san_sudi tyohar* sanasudi',
  trip: 'trip holiday vacation ghoomne ghumne ghoomna sahal phirayla goa_jaana travel_plan',
  phone: 'phone iphone mobile laptop',
  parents: 'parents mummy papa maa_ka maa_ke mother father aai_baba mom dad mummy_papa',
  office: 'office company employer company_wali office_wali corporate',
  score: 'credit_score cibil sibil civil_score cibil_score credit_history cibil_kharab skor credit_rating mera_score my_score score_ke_liye score_kam score_badh* score_kaise score_low score_down score_gir*',
  report: 'credit_report cibil_report',
  power: 'electricity bijli bijlee light_bill power_bill vij vijeche vij_bill veej veejbill electric_bill current_bill vijecha',
  ac: 'ac air_conditioner cooler_ac a_c air_conditioning',
  recharge: 'recharge recharges prepaid sim_plan mobile_plan phone_plan data_pack ricaarj',
  train: 'train railway irctc tatkal',
  delivery: 'delivery food_order food_orders ordering_food online_khana khana_mangana quick_commerce grocery_app grocery_apps food_app food_apps dilivari',
  platformfee: 'platform_fee platform_fees handling_fee handling_charge handling_charges convenience_fee packing_charge packing_charges packaging_charge surge_fee small_cart small_cart_fee rain_fee',
  freedelivery: 'free_delivery minimum_order minimum_cart cart_minimum',
  basket: 'basket cart',
  offer: 'offer offers coupon coupons discount discounts chhoot sut_milte deal deals',
  sale: 'sale big_sale sale_mein mega_sale festive_sale',
  cashback: 'cashback cash_back',
  points: 'reward_points points rewards',
  goods: 'product products item saman samaan maal order parcel_khola delivered shoes phone_received vastu kapde clothes',
  shop: 'shop seller shopping_app online_shop dukandar dukaan dukan website shopping_site ecommerce store dukandaar shopping_website online_seller vikreta',
  shopping: 'shopping kharidna kharedi buying',
  order: 'order orders ordered',
  app: 'app apps application apk aap_download ap',
  apps: 'two_apps kaunse_app which_app kaunsi_app sabhi_apps har_app',
  scheme: 'scheme yojana yojna subsidy',
  group: 'whatsapp_group telegram_group telegram group',
  agent: 'agent agents recovery_agent recovery_agents recovery_wale recovery_wala vasuli vasooli recovery',
  consumer: 'consumer_forum consumer_court consumer_helpline consumer',
  ombudsman: 'ombudsman lokpal banking_lokpal rbi_complaint rbi_me_shikayat complain_to_rbi complaint_to_rbi rbi_ko_shikayat rbi_kade_takrar',
  helpline: 'customer_care customer_care_number helpline toll_free customer_support care_number helpline_number',
  nominee: 'nominee nomini nominees nomination',
  message: 'message sms msg whatsapp_message email mail sandesh',
  link: 'link links url',
  call: 'call called calls phone_aaya phone_aya phone_aala phone_ala caller phone_kar* phone_kiya phone_karke fon_aala call_aaya',
  voice: 'voice awaaz avaaj awaz aawaz video_call ai_voice',
  interest: 'interest byaj byaaj vyaj vyaaj biaj sood intrest interst intrest',
  fee: 'fee fees charge charges shulk faltu_charge extra_charge extra_charges',
  charge: 'charge charges penalty fee fees shulk',
  limit: 'limit maryada simit',
  flat: 'flat_rate flat_interest reducing_rate flat_or_reducing',
  apr: 'apr annual_percentage key_facts key_fact',
  tradingtips: 'trading_tips stock_tips share_tips tips_group paid_tips sure_shot option_trading options_trading futures_trading intraday f_and_o fno tips_channel stock_tip jackpot_call jackpot_calls',
  adviser: 'financial_advisor financial_adviser investment_advisor investment_adviser advisor adviser sebi_registered finance_guru paid_course financial_planner wealth_manager',
  influencer: 'influencer influencers finfluencer youtuber youtube_wala instagram_reel reels instagram_wala youtube_pe youtube_video insta_reel',
  smallbank: 'small_finance_bank cooperative_bank co_operative_bank sahakari_bank sahkari_bank small_bank chhota_bank patsanstha',
  reserve: 'reserve kitna_rakhna buffer',
  emergency: 'emergency_fund emergency emergensi emergency_ke_liye emergency_money rainy_day achanak_kharcha aanibani musibat_ke_liye bure_waqt adchani* apatkaal hard_times bure_time',
  inflation: 'inflation mehngai mehngaai mahangai mahagai prices_rising prices_going_up',
  retire: 'retire retirement retired budhape budhapa nivrutti',
  budgetrule: '50_30_20 budget_rule fifty_thirty kitna_bachana_chahiye kitna_save_karna kitna_percent_save how_much_should_i_save salary_ka_kitna kitna_bachau how_much_of_my_salary kiti_bachat pagarache_kiti kiti_vachva*',
  payrise: 'salary_hike increment salary_badhi salary_badhne pay_rise raise_mila bonus bonus_mila hike promotion pagar_vadh* appraisal',
  gap: 'run_out runs_out ran_out broke short_of_money short_on_money paise_khatam paisa_khatam paise_kam paisa_kam kam_pad* paise_nahi_bache tangi tight_month hath_tang haath_tang mahina_nahi_nikal* salary_se_pehle_khatam paise_sampal* paise_sampt* paise_sampat* paisa_nahi_bacha money_is_over no_money_left kadki tight till_salary salary_tak_paise cash_crunch paise_purat_nahi',
  manage: 'manage how_to_manage kaise_manage kaise_chalau kaise_karu sambhalu kaise_sambhal* kasa_karu kase_karu what_do_i_do what_should_i_do kya_karu kya_karun kya_karoon kay_karu kaay_karu kya_kare kya_karen handle get_by survive kaise_nikalu kaise_kaatu kaise_chalega guzara',
  jobloss: 'lost_my_job lost_job job_gone laid_off layoff layoffs fired job_chali naukri_chali naukri_gayi naukri_gai naukri_geli job_geli nokri_geli job_gayi job_gai naukri_chhoot* unemployed berozgar berojgar naukri_nahi job_nahi_hai notice_period resigned job_chhod* nokri_nahi without_a_job out_of_work no_job left_my_job quit_my_job between_jobs job_chhoot* job_loss job_khatam job_is_gone',
  nopay: 'no_income no_salary salary_nahi_aayi salary_nahi_aai salary_nahi salary_nahi_mili no_pay_this_month kamai_band income_band unpaid_leave zero_income without_income without_salary pagar_nahi pagar_aala_nahi pagar_zala_nahi salary_ruk* kamai_nahi income_stopped income_stops earn_nothing salary_stopped pay_stopped',
  unevenpay: 'freelancer freelance freelancing gig irregular_income uneven_income commission_based income_varies fixed_salary_nahi kabhi_zyada_kabhi_kam kabhi_kam_kabhi_zyada irregular variable_income income_fix_nahi har_mahine_alag kadhi_jasta_kadhi_kami delivery_partner cab_driver gig_worker irregular_salary self_employed income_is_different income_changes_every business_income dhanda kamai_fix_nahi apna_kaam salary_fix_nahi',
  // What happened, or what they want
  minimum: 'minimum_due minimum_amount minimum_payment minimum_amount_due minimum_ammount minimum_bharu minimum_bhar* minimum_pay* minimum_balance_of_card min_due min_amount only_minimum sirf_minimum minimum_hi fakt_minimum minimum_de* pay_the_minimum paying_the_minimum just_the_minimum minimam_du kam_se_kam_amount the_minimum only_the_minimum minimam sirf_minimam minimum_card',
  rollover: 'roll_over rollover revolve revolving carry_forward outstanding_carry baaki_agle_mahine',
  part: 'half part partly aadha adha adhe aadhe thoda thode partial kuch_hissa ardha ardhe thode_paise some_of_it',
  pay: 'pay paying paid payment payments bharna bharu bharun bharo bharne bharaycha dena de_du bhar_du bhar_diya diya kiya karna transfer transferred sent send bheja bheje bhej bhej_diya pathavle pathvale pathavla gaye gaya chala_gaya chale_gaye takle takla kele kela paise_gaye transfar chuka* chukau',
  back: 'back wapas vapas wapis vaapas parat return milega milenge milel recover recovery_of get_it_back',
  cant: 'cant cannot can_t not_able unable nahi_bhar* nahi_de nahi_ho nahi_kar nahi_hoga nahi_bharu bharu_shakat_nahi jamat_nahi can_not nahi_bacha nahi_bachta nahi_bach nahi_bachte rehta_nahi rahat_nahi nahi_hota hota_nahi couldn_t dont_have don_t_have nahi_hai nahi_hain nahit never_manage fail_to rukta_nahi tikta_nahi tikat_nahi urat_nahi vachat_nahi nahi_reh nahi_tik* nahi_paunga nahi_paungi nahi_payenge difficult mushkil kathin struggle bachta_hi_nahi bachte_hi_nahi shillak_nahi nothing_left',
  late: 'late der deri late_ho late_fee late_payment ushir ushira delay delayed latefee overdue due_date_nikal* due_date_miss*',
  missed: 'missed miss_ho miss_hua miss_hui miss_ho_gaya miss_ho_gayi miss chook chuk_gaya chukla chukli skip skipped chhoot_gaya chhoot_gayi rah_gayi rah_gaya rahila',
  forgot: 'forgot forgotten bhool bhul bhool_gaya bhul_gaya visarlo visarle bhulla',
  after: 'after baad nantar',
  freedays: 'interest_free free_days free_period 45_days 50_days bina_byaj without_interest grace_period interest_free_days bina_byaaj byaj_free vyaj_nahi',
  billdate: 'billing_date billing_cycle bill_date statement_date bill_generate* billing_period bill_cycle',
  due: 'due due_date du_date',
  change: 'change badal badalna badlu shift move badalta badlaycha',
  cashout: 'withdraw_cash cash_withdraw* cash_nikal* cash_advance paise_nikal* cash_out cash_kadh* cash_from take_cash taking_cash cash_loan cash_lena cash_lu paise_kadh* paisa_nikal* cash_le',
  limituse: 'limit_use limit_used use_the_limit limit_full full_limit limit_kitni_use utilisation utilization utilizasion percent_of_limit percent_of_the_limit limit_ka_kitna limit_poori limit_puri maxed_out max_out maxing_out limit_ka percentage_of_my_limit limit_should_i_use limit_khatam use_of_limit how_much_of_my_limit how_much_of_the_limit much_limit limit_kiti limit_kitna limit_kitni',
  percent: 'percent percentage pratishat takke',
  use: 'use using used istemal istemaal vapar vaparla heavy_use',
  nocost: 'no_cost no_cost_emi nocost zero_cost zero_interest 0_percent_emi free_emi zero_percent bina_byaj_emi',
  convert: 'convert converting converted badal_du emi_mein emi_me emi_madhe emi_karu emi_kar_du turn_into split_into into_emi',
  full: 'full_payment ek_saath one_shot pura_paisa ek_baar_mein full_amount upfront_payment ekdam purna_paise ek_sath outright',
  close: 'close closing closed band_kar* band_karna band_karu band_karwa* bandh cancel_karna cancel_my cancel surrender cancel_kar* band_karayche band_karaych* get_rid_of bund',
  annualfee: 'annual_fee annual_charge yearly_fee joining_fee annual_fees saalana_fee',
  many: 'many multiple itne bahut_saare bahut_sare several two three four do_do teen char zyada anek khup_sare too_many different_loans do_loan do_credit teen_loan chaar paanch five six kai_loan kai_card',
  keep: 'keep rakhu rakhna rakhun rakhe thevu thevav*',
  chargeback: 'chargeback charge_back charge_bak dispute_a dispute_the dispute_kar* disputed raise_a_dispute dispute',
  wrongcharge: 'wrong_charge wrong_charges galat_charge galat_charges extra_charge_laga charged_wrongly didn_t_buy did_not_buy not_mine mera_nahi maine_nahi_kiya wrongly_charged bina_bataye charges_kaat* charge_kaat* kata_bina without_telling chukicha_charge i_never_made never_made',
  twice: 'twice double do_baar charged_twice double_charge two_times donda don_vela dobara_kat* double_payment duplicate',
  unknown: 'unknown anjaan anjan kisi_aur ajnabi don_t_recogni* unrecognised pata_nahi_kisne pata_nahi_kaise strange not_know kisne unauthori* anolkhi don_t_know_who',
  which: 'which kaunsa kaunsi konsa konsi kaun kaunse kisko kise konta konte kuthla kuthle konti kuthli kis',
  first: 'first pehle pahle pehla pahla aadhi adhi pratham priority before_others sabse_pehle',
  clear: 'clear clearing utaru utarna chukana chukau khatam pay_off payoff paying_off repay fedu fedaych* fedav* nipta* finish',
  fast: 'fast faster quickly jaldi jald lavkar quick soon early',
  rid: 'get_out_of debt_free karz_se_mukt karj_mukt karjmukt loan_se_nikal* chhutkara free_of_debt drowning_in debt_trap karz_mein_doob* karz_mein karz_me loan_ke_jaal karjatun out_of_debt',
  early: 'early prepay prepayment pre_pay part_payment pre_closure preclose preclosure time_se_pehle before_time pehle_chuka* pehle_bhar* pehle_band aadhi_fed* lavkar_fed* in_advance advance_payment jaldi_band jaldi_chuka* jaldi_khatam lump_sum ahead_of_time before_tenure veles_aadhi mudatipurv mudat_aadhi',
  foreclose: 'foreclose foreclosure forecloser four_closure pre_closure preclosure',
  compare: 'compare comparing better behtar kaunsa_sasta tulna changla changle_konte difference farak fark',
  take: 'take taking lena lu lun loon le_lu ghyava ghyaych* ghyav* ghene ghyu before_taking lene_se_pehle ghenya* get_a_loan',
  hidden: 'hidden chhupe chhupa hidden_charges andar_ke lapav*',
  cheap: 'cheap cheaper cheapest sasta saste sasti swasta svasta lowest kam_byaj kam_interest low_interest',
  small: 'small chhota chhoti kam_emi lower_emi low_emi smaller lahan kami',
  long: 'long longer tenure lamba zyada_saal zyada_mahine years many_years saal salon varsh long_term lambe',
  bounce: 'bounce bounced baauns bauns return_ho',
  instant: 'instant turant 5_minute 2_minute instant_loan fatafat minutes_mein quick_loan in_minutes lagech',
  online: 'online onlain',
  contacts: 'contacts contact_list gallery phonebook call_logs',
  regret: 'regret galti_se_le galat_le_liya pachhta* don_t_want_it nahi_chahiye_ab changed_my_mind mistake mis_sold ghaltine bekaar_le wrong_policy ab_nahi_chahiye nako_ahe nako_aahe galti_kar_di',
  giveback: 'give_back give_it_back wapas_kar_du lauta* parat_kar* wapas_kar return_it return_the_loan refund_the_policy wapas_kar_sakte parat_deu parat_det* vapas_kar',
  cancel: 'cancel cancelled cancelling cancellation radd raddh kansal',
  feefirst: 'processing_fee_first advance_fee registration_fee pay_first fee_pehle pehle_fee pehle_paise pehle_paisa asking_for_fee file_charge processing_fee_maang* fee_maang* advance_maang* registration_charge deposit_maang* security_deposit fees_first pehle_gst wants_gst wants_a_fee demand_fee asking_money_first aadhi_fee aadhi_paise fee_magat* paise_magat* fee_mang* pay_a_fee before_giving fee_before paise_maang_rahe paise_mang_rahe asking_for_money asking_for_a_fee asking_a_fee upfront_fee file_charges money_before',
  approved: 'approved pre_approved approve manjoor manzoor manjur',
  harass: 'harass* harras* threat* dhamki dhamka* pareshan tang_kar* gaali gali_de* abuse* abusing bezzati badnaam torture tras tras_de* dhamkavt* dhamkya sata_rahe shaming scaring dara_rahe',
  home: 'home ghar ghari ghar_pe ghar_par ghar_aa*',
  family: 'family gharwalon ghar_walon ghar_wale rishtedaar relatives friends doston dosto contacts_ko nateva* parents colleagues ghar_ke_logon gharchyanna',
  free: 'free muft free_me free_mein mofat phukat',
  rejected: 'rejected reject nahi_mil_raha nahi_mila denied naakar nakar* refused declined nahi_mil_rahi milat_nahi nahi_mil',
  paylater: 'pay_later paylater bnpl buy_now_pay_later buy_now simpl lazypay postpaid_wallet baad_mein_pay baad_me_pay baad_me_paise nantar_paise',
  borrow: 'borrow borrowing borrowed udhaar_lu udhar_lu udhaar_lena karz_lu karz_lena loan_lu loan_lena loan_le_lu udhaar_lun karj_ghe* loan_ghe* udhar_ghe* take_a_loan take_loan taking_a_loan loan_lekar karz_lekar udhaar_lekar karj_kadh* loan_le',
  receive: 'receive receiving receive_money get_money get_paid paise_lene paise_lene_ke_liye paise_aayenge paise_milenge receive_karne receive_karne_ke_liye paise_milav* paise_ghen* to_get_paid paisa_lene paise_pane paise_yet* paise_yetil receive_payment to_receive paise_yenya* credit_hoga',
  collect: 'collect_request payment_request money_request request_aayi request_aai request_aaya request_accept approve_request accept_request collect_reqest paise_ki_request request_approve approve_the_request upi_request request_money collect_call request_bheji sent_a_request',
  resale: 'olx quikr resale second_hand secondhand marketplace buyer kharidar purana_bech* selling_my selling_old bech_raha bech_rahi army_officer juna_vik* bechna',
  wrongperson: 'wrong_person wrong_number wrong_account wrong_upi wrong_upi_id wrong_contact galat_number galat_account galat_aadmi galat_insaan galat_khate galat_upi galat_bande galat_jagah chukichya_number chukichya_khatya* chukichya chukun_dusr* kisi_aur_ko kisi_aur_ke dusre_ko galti_se_kisi galti_se_dusre someone_else wrong_guy accidentally_sent sent_by_mistake by_mistake galti_se_bhej* galti_se_transfer wrong_mobile chukichya_mansala galat_ko dusryala wrong_id wrong_transfer',
  failed: 'failed fail fail_ho fail_ho_gaya fail_hua fail_hui unsuccessful faild phel fel fel_zala phail nahi_hua failure declined_but',
  debited: 'debited deducted kat_gaya kat_gaye kat_gayi kat_liye kaat_liya kaat_liye kat_gya kat_liya paise_gaye money_gone money_cut katle kapale kaple kapla kaple_gele nikal_gaye amount_cut paise_kate kat kate paise_kat* cut_from debit debit_ho kat_rahe kapt* taken_from took_money deduct money_was_taken still_charged charged',
  notgot: 'not_received didn_t_get did_not_get nahi_mila nahi_mile nahi_pahuncha nahi_pahunche nahi_aaya nahi_aaye not_credited didn_t_come nahi_nikla nahi_nikle never_got didn_t_receive milale_nahi mile_nahi mila_nahi aaye_nahi aaya_nahi pahunche_nahi no_cash cash_nahi not_reached did_not_come aale_nahi not_come cash_didn_t nahi_pohocha pohochle_nahi',
  stuck: 'stuck pending atak atka atke processing_mein latak adakl* adkl* hung in_process',
  fraud: 'fraud frauds froud frod fraud_ho scam scams scammed scammer scammers skam cheated cheating cheat thagi thag thug* fasavnuk fasavle fasawle dhokha dhoka dhokhadhadi dhokebaaz fake farzi farji khota phasavnuk phasavl* cyber_crime cybercrime looted loot_liya lut_gaya chuna_laga conned duped phishing froad robbed',
  happened: 'happened ho_gaya hogaya ho_gya hua_hai hua_mere_saath mere_saath zala jhala zale zali i_was i_got i_have_been i_ve_been got_scammed got_cheated lost_money lost gaye liya le_liye majhya* mujhse been_scammed shikaar victim fas_gaya phas_gaya lut_gaya ho_gyi ho_gayi mazya* cheated_me scammed_me from_me uda_liye uda_liya udavle',
  now: 'now abhi turant immediately right_now aata lagech abhi_abhi just_now minutes_ago',
  shared: 'shared share_kar_diya bata_diya de_diya diya batadiya sangitla sangitala dila told_them gave told bata_di de_di share_kiya share_kela batadi share_kar_di gave_him gave_them',
  hacked: 'hacked hack hack_ho haik hacker',
  emptied: 'emptied empty khaali khali saaf_ho saaf_kar saf_kar rikama rikame zero_ho_gaya sab_nikal wiped_out sab_paise',
  clicked: 'clicked click click_kiya click_kar_diya opened_a_link open_kiya click_ho daba_diya click_kela',
  liable: 'liable liability zero_liability zimmedar jimmedar jababdar responsible who_pays bank_refund_karega bank_dega bank_paise_dega bank_will_refund kaun_bharega bank_wapas zimmedari bank_return bank_have_to_refund bank_have_to_pay bank_give_back bank_parat bank_wapas_karega bharpai',
  days: 'days din divas how_many_days kitne_din within time_limit kab_tak kiti_divas deadline',
  rule: 'rule rules niyam kanoon kaanoon law kayda kaayda allowed niyam_kya guidelines',
  compensation: 'compensation muavza muawza harjana compensate bharpai nuksan_bharpai',
  kyc: 'kyc k_y_c kyc_update kyc_expire* re_kyc ke_vai_si kaivaisi kevaaysi pan_update pan_card_update aadhaar_update kyc_pending kevaisi kevaysi',
  ask: 'ask asks asking asked maang maangne maang_raha maang_rahe maang_rahi mang mang_raha mang_rahe magto magte magat magtoy mangat magitla maanga wants puchh* pooch* vichar*',
  real: 'real genuine asli sach sahi_hai fake farzi safe legit trust bharosa sachcha asal original nakli authentic believe is_this_true khota trusted',
  blocked: 'blocked block suspend* band_ho_jayega band_hoil block_ho deactivat* freeze frozen',
  screenshare: 'screen_share screen_sharing screenshare share_screen share_my_screen share_the_screen anydesk any_desk teamviewer team_viewer quick_support quicksupport rustdesk screen_dikha* remote_access screen_share_kar* screen_sharing_app see_my_screen control_my_phone',
  remote: 'remote remotely',
  file: 'apk apk_file file apk_link',
  install: 'install download daunlod instal downlod',
  arrest: 'arrest digital_arrest digital_arest giraftar giraftaar atak_karnar jail warrant arrest_warrant',
  police: 'police pulis cbi customs_officer ed_officer narcotics crime_branch court_notice cyber_police polis officer_bol trai',
  job: 'job jobs naukri nokri work_from_home part_time internship kaam vacancy',
  task: 'task tasks like_karne rating_dene youtube_like review_dene like_videos liking_videos telegram_task prepaid_task google_review',
  lottery: 'lottery lotri kbc lucky_draw jackpot spin_the_wheel laatri',
  prize: 'prize inaam inam gift_mila won_a jeeta jeet_gaye baksis bakshis iphone_jeeta you_have_won',
  doublemoney: 'double_money paisa_double paise_double double_kar* double_ho duguna dugna dupat duppat double_in double_my double_hone 10x guna_ho 25_din_mein tigna money_doubles dam_duppat double_karke',
  sure: 'guaranteed guarantee guaranted garanti pakka confirmed_return assured fixed_return fix_return hami sure_return risk_free no_risk bina_risk garantee khatri',
  high: 'high higher very_high zyada jyada bahut_zyada 20_percent 30_percent 5_percent_per_month 2_percent_daily jasta huge itna_zyada too_much khup',
  return: 'return returns ritarn munafa profit labh nafa paratava',
  daily: 'daily roz har_din per_day every_day daily_income roj daily_profit',
  chain: 'mlm chain_system network_marketing add_members join_karwao refer_and_earn_scheme pyramid ponzi member_banao log_jodo joining_people chit_fund',
  invest: 'invest investing investment investments nivesh lagau lagana lagaun guntav* guntvu guntavnuk paisa_lagana invest_karu invest_karna gunta* paise_lagau niwesh',
  newnumber: 'new_number naye_number nayi_number navin_number different_number dusre_number unknown_number whatsapp_dp profile_photo new_whatsapp naveen_number anjaan_number',
  friend: 'friend friends dost doston mitra relative cousin chacha mama uncle rishtedaar brother sister maitrin behen mere_bhai bhai_ne',
  boss: 'boss manager ceo sir_ka senior',
  urgent: 'urgent urgently jaldi emergency_hai hospital_mein turant hospital right_away tatdi*',
  clone: 'clone cloned cloning copy copied same_voice jaisi_awaaz deepfake',
  search: 'google_search google_pe google_se search google_par googled google_var',
  rentout: 'rent_my_account rent_out_my account_rent account_kiraye kiraye_pe use_my_account account_use apna_account khata_bhadyane lend_my_account account_bhadyane mera_account_use use_your_account rent_your account_number_de_do route_money pass_money commission_milega commission_on_transfer',
  lend: 'lend udhaar_du udhaar_dena usne_maanga lending udhar_du udhar_deu usne_deu lend_my',
  credited: 'credited credit_ho aa_gaye aaye aaya jama came_into received_money jama_zale credited_to aa_gya paise_aaye paise_aa_gaye money_came aale ale',
  gone: 'gone chala_gaya nahi_aa_raha band_ho_gaya gela suddenly_stopped band_zale nahi_hai',
  swap: 'sim_swap duplicate_sim sim_copy esim_convert swap sim_band',
  lost: 'lost kho_gaya kho_gayi gum gum_gaya harav* gum_ho',
  stolen: 'stolen chori chori_ho churaya chorila snatched chhin_gaya',
  // Saving
  save: 'save saving savings bacha bachana bachau bachaun bachat vachvu vachvay* vachav* bachaye bachane bachat_kaise save_karu save_karna bach bachta bachte jodna jodu jama_karna shillak put_aside set_aside paise_bach* vachat vachatya* reduce cut_down kam_karu kam_kare kam_karna kam_kaise kami_karu kami_kas* lower bachayein',
  start: 'start starting shuru shuruaat suru suruvat kaise_shuru begin beginner kahan_se_shuru first_time new_to kuthun_suru',
  much: 'how_much kitna kitne kitni kiti',
  habit: 'habit aadat savay discipline sudhar* savayi',
  payday: 'payday salary_aate salary_aati salary_day pagar_yet* salary_ke_din salary_comes as_soon_as_salary',
  meaning: 'what_is what_s what_are kya_hai kya_hota kya_hoti matlab meaning explain samjhao samjha samjhaiye samjhaao mhanje mhanaje samjav* kay_aste kay_asate kay_ahe kaay_aahe kaise_kaam how_does how_do kaise_hota batao_kya arth samajh kay_asto kay_asta kasa_kaam kase_kaam tell_me_about kya_cheez',
  break: 'break breaking tod todna todu todun modu modna modaych* todne todni break_kar tudva* mod',
  or: 'or ya kinva ki_nahi versus vs better_than ya_phir',
  park: 'park_money park_my_money park_it paise_park park surplus extra_paise',
  idle: 'idle lying lying_around pada_hai pade_hain pade_hai padi_hai aise_hi_pada bekaar_pada sitting padun padlet pade pada padun_aahet rakhe_hain',
  money: 'money paise paisa paiso rupees rupaye amount paisay paishe cash',
  risk: 'risk jokhim jokham jokhim_bhara',
  where: 'where kahan kaha kidhar kuthe kuthey',
  put: 'put rakhu rakhna rakhun lagau dalu daalu daalna thevu thevav* takav* taku park dalna rakhe thevaych* takaych*',
  safe: 'safe surakshit suraksit secure safety suraksha doob dub_jayega bharosemand sahi_hai risky danger dangerous',
  fall: 'fall fell falling falls gir gira gir_gaya gir_gaye giraavat loss nuksan nuksaan ghata negative down crash neeche ghasarla padla padle toota minus_mein red_mein tota toti kami_zali niche gir_raha',
  stop: 'stop stopping stops band rok rokna roku bandh cancel band_karu band_karun band_kar thamb* thamba* pause band_karna band_karaych* turn_off end_the get_rid_of hatau hatana hatao off_kar unsubscribe cancelling cancle kansal',
  stopped: 'stopped cancelled already_cancelled band_kar_diya band_kiya cancel_kar_diya cancel_kiya cancel_kela band_kela after_cancelling i_cancelled had_cancelled even_after cancel_karne_ke_baad band_karne_ke_baad band_kelyavar cancel_kelyavar kar_diya_tha cancel_kelya*',
  withdraw: 'withdraw withdrawal withdrawing nikal nikalna nikalu nikaal nikaalna nikalne kadhu kadhta kadhay* kadhu_shakto take_out taking_out vidraa nikaalne nikaal_sakta kadh* nikalwa* get_my_pf access',
  good: 'good achha accha acha changla changli faydemand sahi worth worth_it theek thik fayda useful faayda fayde changle samajhdari profitable',
  auto: 'automatic automatically auto apne_aap aapoaap standing_order',
  fail: 'fail_ho fails failing doob dub doob_gaya dooba bankrupt shut_down band_ho_gaya band_ho_jaye collapse budali budla buda band_padl* band_padli goes_under diwaliya',
  spread: 'diversif* diversification eggs_in_one one_basket sab_ek_jagah ek_hi_jagah ekach_thikani all_in_one everything_in_one spread_my split_my_money mix',
  death: 'death die dies died marne mar_jaye mrityu guzar_jaye mrutyu passes_away gone_forever mar_jau',
  need: 'need needed zaroori zaruri jaruri chahiye garaj necessary important garajeche hava havi zarurat jarurat required',
  choose: 'choose choosing chun chunna kaise_chune select kaunsa_le nivad* pick kaunsi_le konti_ghyav* konsi_lu best kaunsa_lu kaunsi_lu which_one buying kharidne',
  check: 'check checking dekhna dekhu look_for what_to_check kya_dekhu kya_dekhna kya_dekhe paha* pahav* tapas* dhyan look_at',
  forced: 'forced forcing force jabardasti zabardasti compulsory compulsary must_take lena_padega majboor zaroori_bol* saktiche sakti jabaran bol_raha_lena lena_hi_padega insisting mandatory insists anivarya',
  unasked: 'never_asked didn_t_ask didn_t_apply bina_puche bina_pooche bina_poochhe without_asking not_asked maine_nahi_maanga nahi_manga na_vicharta na_magta bina_maange',
  with: 'with ke_saath ke_sath sobat along_with saath saath_mein',
  claim: 'claim claims klem claim_karna klaim cashless_claim hospital_bill',
  claimrefused: 'claim_rejected claim_reject claim_refused claim_denied claim_nahi reject_claim rejected_my_claim claim_nakar* claim_pass_nahi claim_late claim_atka reject_kar_diya rejected refused reject_kela nakarla denied reject_ho claim_pending claim_stuck reject_kiya',
  illness: 'illness bimari beemari disease diabetes sugar bp aajar purani_bimari pre_existing thyroid ajar',
  tell: 'tell batana batau bataun hide chhupa* chupa* disclose sangu sangav* declare lapav* bataye mention',
  less: 'less kam kami reduce bachau bachaye save bacha vachav* bachana kaise_bachaye vachva*',
  salary: 'salary tankhwah tankha pagar vetan salaried paycheck selary pagaar',
  proof: 'proof proofs declaration investment_proof office_proof purava documents_for_tax form_124 investment_declaration',
  rent: 'rent kiraya kiraye bhada bhade bhadyache landlord makaan_malik',
  budget: 'budget bajet budjet kharcha_plan plan_the kharche kharcha kitna_kharcha',
  overspend: 'overspend overspending zyada_kharch zyada_kharcha jyada_kharcha jasta_kharch control rok_nahi khup_kharch bahut_kharcha bahut_kharch too_much_on spend_too_much control_nahi tempted lalach avoid_spending spend_too kharch_ho',
  before: 'before pehle pahle aadhi',
  find: 'find list dekhu kahan_dekhu where_can_i_see kaise_pata kitne_chal kuthe_baghu see_all kaunse_chal how_many',
  avoid: 'avoid bachu bachein avoid_karu tal* talu skip kaise_hataye kaise_hatau tyache_tal*',
  costly: 'costly expensive mehnga mehnge mahag mehngi mahaag pricey mehenga mehenge',
  trick: 'dark_pattern dark_patterns tricked_me chalaki trick fake_countdown countdown forced_to_buy',
  added: 'added add_ho jod_diya add_kar_diya apne_aap_add add_kela slipped_in sneaked automatically_added add_kiya jodla auto_added extra_item',
  hurry: 'hurry only_2_left countdown timer jaldi_karo limited_time last_chance ends_soon ending_soon only_left khatam_hone',
  worth: 'worth worth_it sach_mein really fayda faayda faida useful value sahi good real kaam_ka kamacha actually fayde actually_save',
  nodata: 'no_data without_data bina_data sirf_calling only_calling only_calls calling_only data_nahi voice_only bina_internet fakt_calling calls_only only_call incoming',
  refund: 'refund refunds rifand refand refund_nahi paise_wapas paisa_wapas money_back paise_parat paise_vapas',
  faulty: 'faulty defective kharab damaged toota tuta broken not_working kharaab phatla futla phutla kaam_nahi different_from wrong_item galat_item galat_saman tutlele kharab_nikla not_as_described wrong_size wrong_product galat_product chukichi_vastu expired',
  noanswer: 'no_reply not_replying not_responding jawab_nahi nahi_sun* sunta_nahi sun_nahi doesn_t_reply not_answering ignore* ignoring response_nahi reply_nahi uttar_nahi aikat_nahi not_listening no_response sunte_nahi nahi_sunte kuch_nahi_kar* nothing_happened dakhal_ghet_nahi hearing_nothing',
  complain: 'complain complaint complaints shikayat shikayet takrar kahan_shikayat complaint_kahan complane kampalet takraar',
  refuse: 'refuse refuses refusing refused mana_kar mana_kar_diya nakar* won_t inkaar nahi_de_raha nahi_de_rahe nakaar det_nahi nahi_de_rahi deny denies',
  bill: 'bill bills statement outstanding bil bilache',
  buy: 'buy buying purchase kharidu kharidna kharidun lena ghyaych* shopping_karu swipe',
  when: 'when kab kadhi kis_din',
  why: 'why kyun kyu kyon ka_lag* kashala kis_liye',
  // Kinds of figure that change
  rate: 'rate rates dar byaj_dar interest_rate returns_kitna rate_kya vyaj_dar vyajdar ret ka_rate',
  price: 'price prices bhav bhaav daam kimat keemat price_today bhav_kya kimmat',
};

/** The same sound spelled in the ways people, keyboards and microphones spell it. */
export function fold(word: string): string {
  return word.replace(/chh/g, 'ch').replace(/ck/g, 'k').replace(/ph/g, 'f').replace(/sh/g, 's').replace(/([kgtdbj])h/g, '$1')
    .replace(/c(?=[eiy])/g, 's').replace(/c(?!h)/g, 'k').replace(/q/g, 'k').replace(/au|aw/g, 'o').replace(/w/g, 'v').replace(/z/g, 'j').replace(/x/g, 'ks')
    .replace(/ue\b|yu/g, 'u').replace(/ee|ie\b/g, 'i').replace(/oo|ou/g, 'u').replace(/a[iy]|e[iy]/g, 'e').replace(/y\b/, 'i')
    .replace(/m(?=[pb])/g, 'n').replace(/(.)\1+/g, '$1');
}
/** What is left of a long word when its vowels go, for "minimam" and "insurense". Short words would all look alike. */
const bones = (w: string) => { const b = w[0] + w.slice(1).replace(/[aeiouy]/g, ''); return w.length >= 6 && b.length >= 4 ? b : ''; };

/** Little words that would sound like something else once they are folded: "kal" is no call, and "pe" pays nothing. */
const LITTLE = new Set('kal ke ka ki ko pe be ge le de se me re'.split(' '));
/** What Marathi and Hindi put on the end of a word: "cardchi", "loansathi", "vimyala". */
const ENDING = /(?:chyasati|sati|madun|kadun|made|chya|chan|cha|chi|che|var|la|na|ne|ni|tun)$/;
/** Three letters are all of a short word, so "ppf" and "pf" stay apart. */
const heardAs = (w: string) => (LITTLE.has(w) ? `-${w}` : w.length <= 3 && !/[aeiouy]{2}|[aeiou]y|[wzqx]/.test(w) ? w.replace(/^c(?=[aou])/, 'k').replace(/^ph/, 'f') : fold(w));

/** The words of a question, folded. Single letters said apart, "e m i", are one word. */
export function wordsOf(heard: string): string[] {
  const plain = roman(heard.normalize('NFC')).toLowerCase().replace(/[’'`.]/g, ' ').replace(/%/g, ' percent ')
    .replace(/(?<![\p{L}\d])(?:[a-z][\s-]+){2,}[a-z](?![\p{L}\d])|(?<![\p{L}\d])(?:f d|r d|p f|a c|q r|m f)(?![\p{L}\d])/gu, (m) => m.replace(/[\s-]+/g, ''));
  return (plain.match(/[\p{L}\p{M}\d]+/gu) ?? []).map(heardAs);
}

const whole = new Map<string, Set<string>>();
const loose = new Map<string, Set<string>>();
const starts: [string, string][] = [];
const phrases = new Map<string, [string[], string][]>();
const put = (m: Map<string, Set<string>>, k: string, idea: string) => m.get(k)?.add(idea) ?? m.set(k, new Set([idea]));
for (const [idea, line] of Object.entries(WORDS)) for (const said of line.split(' ')) {
  const parts = said.split('_').map((w) => heardAs(w.replace('*', '')) + (w.endsWith('*') ? '*' : ''));
  if (parts.length > 1) { const head = parts[0].replace('*', ''); phrases.set(head, [...(phrases.get(head) ?? []), [parts, idea]]); }
  else if (said.endsWith('*')) starts.push([parts[0].slice(0, -1), idea]);
  else { put(whole, parts[0], idea); if (bones(parts[0])) put(loose, bones(parts[0]), idea); }
}
const fits = (want: string, word: string | undefined) => word !== undefined && (want.endsWith('*') ? word.startsWith(want.slice(0, -1)) : word === want || (!!bones(want) && bones(want) === bones(word)));

const meant = (w: string) => whole.get(w) ?? (bones(w) ? loose.get(bones(w)) : undefined);

/** Every idea in a question, with the place of the first word that said it. */
export function ideasIn(heard: string): Map<string, number> {
  const words = wordsOf(heard);
  const found = new Map<string, number>();
  const add = (idea: string, at: number) => { if (!found.has(idea)) found.set(idea, at); };
  words.forEach((w, i) => {
    const known = meant(w) ?? (ENDING.test(w) && w.length > 5 ? meant(w.replace(ENDING, '')) : undefined);
    known?.forEach((idea) => add(idea, i));
    for (const [head, idea] of starts) if (w.startsWith(head)) add(idea, i);
    for (const [parts, idea] of phrases.get(w) ?? []) if (parts.every((p, n) => fits(p, words[i + n]))) add(idea, i);
  });
  return found;
}
/** Whether a word means something here already, so that it isn't taken for a name. */
export const isIdea = (word: string): boolean => !!meant(heardAs(roman(word).toLowerCase()));
export const IDEAS: ReadonlySet<string> = new Set(Object.keys(WORDS));
