Pod::Spec.new do |s|
  s.name = 'SpendGuard'
  s.version = '1.0.0'
  s.summary = 'Shows the budget in the Dynamic Island and on the Lock Screen'
  s.author = 'SpendIQ'
  s.homepage = 'https://github.com/sakshi-dhenge/SpendIQ'
  s.license = 'UNLICENSED'
  s.source = { git: 'https://github.com/sakshi-dhenge/SpendIQ.git' }
  s.platforms = { ios: '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  # app/ and widget/ are compiled by those two targets instead. See plugins/withBudgetWidget.js.
  s.source_files = '*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
