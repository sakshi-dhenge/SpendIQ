require 'xcodeproj'

project = Xcodeproj::Project.new(ARGV.fetch(0))
target = project.new_target(:ui_test_bundle, 'Screens', :ios, '17.0')
target.add_file_references([project.new_file(File.join(__dir__, 'Screens.swift'))])
target.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.spendiq.screens',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'CODE_SIGN_IDENTITY' => '-'
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_test_target(target)
scheme.save_as(project.path, 'Screens')
