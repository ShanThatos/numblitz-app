Pod::Spec.new do |s|
  s.name           = 'NumblitzPaste'
  s.version        = '1.0.0'
  s.summary        = 'Pastes pictures into a text box'
  s.license        = 'MIT'
  s.author         = 'NumBlitz'
  s.homepage       = 'https://numblitz.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/ShanThatos/numblitz-app.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
