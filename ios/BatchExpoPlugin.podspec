require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'BatchExpoPlugin'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = package['license']
  s.author         = package['author']
  s.homepage       = package['homepage']
  s.platforms      = {
    :ios => '15.0',
  }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/BatchLabs/batch.com-expo-plugin' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'RNBatchPush'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
  # Templates copied into the app's notification service extension by the
  # config plugin. They import BatchExtension, which this pod doesn't link.
  s.exclude_files = "rich-notifications/**/*"
end
