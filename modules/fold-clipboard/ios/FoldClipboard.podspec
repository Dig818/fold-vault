Pod::Spec.new do |s|
  s.name = 'FoldClipboard'
  s.version = '1.0.0'
  s.summary = 'Local write-only clipboard bridge'
  s.description = 'Writes device-local temporary plain text.'
  s.author = 'Fold'
  s.homepage = 'https://github.com/Dig818/fold-vault'
  s.license = { :type => 'Proprietary' }
  s.source = { :git => 'https://github.com/Dig818/fold-vault.git' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
