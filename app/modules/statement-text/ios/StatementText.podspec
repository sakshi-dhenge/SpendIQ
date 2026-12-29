Pod::Spec.new do |s|
  s.name = 'StatementText'
  s.version = '1.0.0'
  s.summary = 'Read positioned words from a bank PDF on this phone'
  s.author = 'SpendIQ'
  s.homepage = 'https://github.com/sakshi-dhenge/SpendIQ'
  s.license = 'UNLICENSED'
  s.source = { git: 'https://github.com/sakshi-dhenge/SpendIQ.git' }
  s.platforms = { ios: '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'PDFKit'
  s.source_files = '*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
