from pathlib import Path
p=Path('ios/IconLab/AppDelegate.swift')
s=p.read_text().replace('    let delegate = ReactNativeDelegate()', '''    let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    let dest = docs.appendingPathComponent("memory.csv")
    FileManager.default.createFile(atPath: dest.path, contents: nil)
    let handle = try! FileHandle(forWritingTo: dest)
    let timer = DispatchSource.makeTimerSource(queue: DispatchQueue.global(qos: .utility))
    timer.schedule(deadline: .now(), repeating: .milliseconds(50))
    timer.setEventHandler {
      var info = task_vm_info_data_t()
      var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / 4)
      let result = withUnsafeMutablePointer(to: &info) {
        $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
          task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
        }
      }
      if result == KERN_SUCCESS {
        let line = "\\(Int(Date().timeIntervalSince1970*1000)),\\(info.phys_footprint)\\n"
        try? handle.write(contentsOf: Data(line.utf8))
      }
    }
    timer.resume()
    self.sampler = timer
    let delegate = ReactNativeDelegate()''').replace('  var window:', '  var sampler: DispatchSourceTimer?\n  var window:').replace('return Bundle.main.url(forResource: "main", withExtension: "jsbundle")','''let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    let selection = try? String(contentsOf: docs.appendingPathComponent("selection"), encoding: .utf8)
    return Bundle.main.url(forResource: selection ?? "main", withExtension: "jsbundle")''')
p.write_text(s)
