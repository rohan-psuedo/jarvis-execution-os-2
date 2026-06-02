"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Plus, Download, Trash2 } from "lucide-react"

interface Task {
  id: string
  text: string
  completed: boolean
  createdAt: number
  startup?: "LUMI" | "VYBE" | "CONV" | "SNAP"
}

interface Document {
  id: string
  title: string
  content: string
  updatedAt: number
}

interface CalendarTask {
  id: string
  text: string
  date: string
  time?: string
  startup?: string
  for?: string // Added for property
}

interface Client {
  id: string
  name: string
  onboardDate: string
  workStartDate: string
  workEndDate?: string
  budget: number
  amountPaid: number
  currency: string // Added currency support
  workAssigned: string
  domain: string
  status: "active" | "completed" | "paused"
  notes: string
  receivedFrom: string
  receivedBy: string
  receiptAmountReceived: string
  amountInWords: string
  paymentMode: "cash" | "bank-transfer" | "upi" | "cheque"
  chequeNumber: string
  paymentFor: string
  balanceDue: string
  receiverSignature: string
  receiverName: string
  clientSignature: string
  receiptClientName: string
}

type Mode = "EXEC" | "LUMI" | "VYBE" | "CONV" | "SNAP" | "DOCS" | "CAL" | "CLIENTS"

export default function JarvisExecutionOS() {
  const [mode, setMode] = useState<Mode>("EXEC")
  const [tasks, setTasks] = useState<Task[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [calendarTasks, setCalendarTasks] = useState<CalendarTask[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null)
  const [newTaskText, setNewTaskText] = useState("")
  const [selectedStartup, setSelectedStartup] = useState<"LUMI" | "VYBE" | "CONV" | "SNAP" | undefined>(undefined)
  const [showCalendarPicker, setShowCalendarPicker] = useState(false)
  const [selectedDate, setSelectedDate] = useState("")
  const [calendarTaskText, setCalendarTaskText] = useState("")
  const [calendarTaskTime, setCalendarTaskTime] = useState("")
  const [calendarTaskStartup, setCalendarTaskStartup] = useState<string>("")
  const [calendarTaskFor, setCalendarTaskFor] = useState("") // Added state for "whom" or recipient
  const [showClientForm, setShowClientForm] = useState(false)
  const [clientForm, setClientForm] = useState<Partial<Client>>({
    status: "active",
    currency: "INR", // Default currency
    paymentMode: "bank-transfer",
  })
  const [mounted, setMounted] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    const storedTasks = localStorage.getItem("jarvis-tasks")
    const storedDocs = localStorage.getItem("jarvis-docs")
    const storedCal = localStorage.getItem("jarvis-calendar")
    const storedClients = localStorage.getItem("jarvis-clients")

    if (storedTasks) setTasks(JSON.parse(storedTasks))
    if (storedDocs) {
      const docs = JSON.parse(storedDocs)
      setDocuments(docs)
      if (docs.length > 0) setSelectedDoc(docs[0].id)
    }
    if (storedCal) setCalendarTasks(JSON.parse(storedCal))
    if (storedClients) setClients(JSON.parse(storedClients))
  }, [])

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("jarvis-tasks", JSON.stringify(tasks))
      localStorage.setItem("jarvis-docs", JSON.stringify(documents))
      localStorage.setItem("jarvis-calendar", JSON.stringify(calendarTasks))
      localStorage.setItem("jarvis-clients", JSON.stringify(clients))
    }
  }, [tasks, documents, calendarTasks, clients, mounted])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === "n" || e.key === "N") {
        e.preventDefault()
        document.getElementById("task-input")?.focus()
      } else if (e.key === "1") {
        setMode("LUMI")
      } else if (e.key === "2") {
        setMode("VYBE")
      } else if (e.key === "3") {
        setMode("CONV")
      } else if (e.key === "4") {
        setMode("SNAP")
      } else if (e.key === "d" || e.key === "D") {
        setMode("DOCS")
      } else if (e.key === "c" || e.key === "C") {
        setMode("CAL")
      } else if (e.key === "Escape") {
        setMode("EXEC")
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  useEffect(() => {
    const checkDeadlines = () => {
      const now = new Date()
      const currentDate = now.toISOString().split("T")[0]
      const currentTime = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })

      calendarTasks.forEach((task) => {
        if (task.date === currentDate && task.time === currentTime) {
          // Play notification sound
          const audio = new Audio("/notification.mp3")
          audio.play().catch(() => {
            // Fallback to system beep if audio file not available
            const beep = new Audio(
              "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG",
            )
            beep.play()
          })

          // Show browser notification if available
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Jarvis Execution OS", {
              body: `Deadline: ${task.text}`,
              icon: "/favicon.ico",
            })
          }
        }
      })
    }

    // Request notification permission on mount
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }

    // Check every minute
    const interval = setInterval(checkDeadlines, 60000)
    return () => clearInterval(interval)
  }, [calendarTasks])

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskText.trim()) return

    const newTask: Task = {
      id: Date.now().toString(),
      text: newTaskText.trim(),
      completed: false,
      createdAt: Date.now(),
      startup: selectedStartup,
    }

    setTasks([...tasks, newTask])
    setNewTaskText("")
    setSelectedStartup(undefined)
  }

  const toggleTask = (id: string) => {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)))
  }

  const deleteTask = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setTasks(tasks.filter((task) => task.id !== id))
  }

  const deleteAllCompleted = () => {
    setTasks(tasks.filter((task) => !task.completed))
  }

  const exportTasks = () => {
    const dataStr = JSON.stringify(tasks, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `jarvis-tasks-${new Date().toISOString().split("T")[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const getFilteredTasks = () => {
    if (mode === "EXEC") return tasks
    return tasks.filter((t) => t.startup === mode)
  }

  const filteredTasks = getFilteredTasks()
  const incompleteTasks = filteredTasks.filter((t) => !t.completed).sort((a, b) => a.createdAt - b.createdAt)
  const forcedTask = incompleteTasks[0] || null
  const otherTasks = incompleteTasks.slice(1)
  const completedTasks = filteredTasks.filter((t) => t.completed).sort((a, b) => b.createdAt - a.createdAt)

  const addDocument = () => {
    const newDoc: Document = {
      id: Date.now().toString(),
      title: "Untitled Document",
      content: "",
      updatedAt: Date.now(),
    }
    setDocuments([...documents, newDoc])
    setSelectedDoc(newDoc.id)
  }

  const updateDocument = (id: string, updates: Partial<Document>) => {
    setDocuments(documents.map((doc) => (doc.id === id ? { ...doc, ...updates, updatedAt: Date.now() } : doc)))
  }

  const addCalendarTask = () => {
    if (!calendarTaskText.trim() || !selectedDate) return

    let formattedTime = undefined
    if (calendarTaskTime) {
      const [hours, minutes] = calendarTaskTime.split(":")
      const hour = Number.parseInt(hours)
      const ampm = hour >= 12 ? "PM" : "AM"
      const hour12 = hour % 12 || 12
      formattedTime = `${hour12.toString().padStart(2, "0")}:${minutes} ${ampm}`
    }

    const newTask: CalendarTask & { for?: string } = {
      // Updated interface with for property
      id: Date.now().toString(),
      text: calendarTaskText.trim(),
      date: selectedDate,
      time: formattedTime,
      startup: calendarTaskStartup || undefined,
      for: calendarTaskFor.trim() || undefined,
    }

    setCalendarTasks([...calendarTasks, newTask])
    setCalendarTaskText("")
    setSelectedDate("")
    setCalendarTaskTime("")
    setCalendarTaskStartup("")
    setCalendarTaskFor("") // Reset field
    setShowCalendarPicker(false)
  }

  const deleteCalendarTask = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setCalendarTasks(calendarTasks.filter((task) => task.id !== id))
  }

  const addClient = () => {
    if (!clientForm.name?.trim()) return

    const newClient: Client = {
      id: Date.now().toString(),
      name: clientForm.name.trim(),
      onboardDate: clientForm.onboardDate || new Date().toISOString().split("T")[0],
      workStartDate: clientForm.workStartDate || new Date().toISOString().split("T")[0],
      workEndDate: clientForm.workEndDate,
      budget: clientForm.budget || 0,
      amountPaid: clientForm.amountPaid || 0,
      currency: clientForm.currency || "INR", // Save currency
      workAssigned: clientForm.workAssigned || "",
      domain: clientForm.domain || "",
      status: clientForm.status || "active",
      notes: clientForm.notes || "",
      receivedFrom: clientForm.receivedFrom || clientForm.name.trim(),
      receivedBy: clientForm.receivedBy || "",
      receiptAmountReceived: clientForm.receiptAmountReceived || `₹${(clientForm.amountPaid || 0).toLocaleString("en-IN")}`,
      amountInWords: clientForm.amountInWords || "",
      paymentMode: clientForm.paymentMode || "bank-transfer",
      chequeNumber: clientForm.chequeNumber || "",
      paymentFor: clientForm.paymentFor || clientForm.workAssigned || "",
      balanceDue:
        Math.max(0, (clientForm.budget || 0) - (clientForm.amountPaid || 0)) === 0
          ? "NIL"
          : `₹${Math.max(0, (clientForm.budget || 0) - (clientForm.amountPaid || 0)).toLocaleString("en-IN")}`,
      receiverSignature: clientForm.receiverSignature || "",
      receiverName: clientForm.receiverName || "",
      clientSignature: clientForm.clientSignature || "",
      receiptClientName: clientForm.receiptClientName || clientForm.name.trim(),
    }

    setClients([...clients, newClient])
    setClientForm({ status: "active", currency: "INR", paymentMode: "bank-transfer" })
    setShowClientForm(false)
  }

  // Added updateClientStatus function
  const updateClientStatus = (clientId: string, status: Client["status"]) => {
    setClients(clients.map((c) => (c.id === clientId ? { ...c, status } : c)))
  }

  const exportClientCard = async (clientId: string) => {
    const client = clients.find((item) => item.id === clientId)
    if (!client) return

    try {
      const scale = 2
      const width = 800
      const height = 440
      const canvas = document.createElement("canvas")
      canvas.width = width * scale
      canvas.height = height * scale
      const context = canvas.getContext("2d")
      if (!context) throw new Error("Unable to create the report canvas.")

      context.scale(scale, scale)
      context.fillStyle = "#ffffff"
      context.fillRect(0, 0, width, height)
      context.strokeStyle = "#000000"
      context.lineWidth = 4
      context.strokeRect(12, 12, width - 24, height - 24)

      context.fillStyle = "#000000"
      context.font = "700 36px monospace"
      context.fillText(client.name.toUpperCase(), 40, 74)

      context.font = "700 12px monospace"
      context.fillStyle = "#6b7280"
      context.fillText("TIMELINE", 44, 132)
      context.fillText("FINANCIALS", 430, 132)

      context.fillStyle = "#000000"
      context.font = "700 17px monospace"
      context.fillText(`START: ${client.workStartDate}`, 44, 166)
      context.fillText(`END: ${client.workEndDate || "ONGOING"}`, 44, 196)
      context.fillText(`BUDGET: ${client.currency} ${client.budget.toLocaleString()}`, 430, 166)
      context.fillText(`PAID: ${client.currency} ${client.amountPaid.toLocaleString()}`, 430, 196)
      context.fillText(`MODE: ${(client.paymentMode || "bank-transfer").replace("-", " ").toUpperCase()}`, 430, 226)

      const paymentProgress = Math.min(100, Math.round((client.amountPaid / (client.budget || 1)) * 100))
      context.font = "700 12px monospace"
      context.fillStyle = "#6b7280"
      context.fillText("ENGAGEMENT STATUS", 44, 264)
      context.strokeStyle = "#000000"
      context.lineWidth = 3
      context.strokeRect(44, 286, 712, 22)
      context.fillStyle = "#000000"
      context.fillRect(47, 289, Math.max(0, (706 * paymentProgress) / 100), 16)
      context.font = "700 12px monospace"
      context.fillText("PAYMENT PROGRESS", 44, 336)
      context.textAlign = "right"
      context.fillText(`${paymentProgress}%`, 756, 336)
      context.font = "700 12px monospace"
      context.fillText("LUPUS AI LABS PVT. LIMITED", 756, 364)
      context.textAlign = "left"

      const image = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error("Unable to create the report image."))
        }, "image/png")
      })
      const imageUrl = URL.createObjectURL(image)
      const link = document.createElement("a")
      link.href = imageUrl
      link.download = `client-report-${clientId}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000)
    } catch (error) {
      console.error("[v0] Export failed:", error)
      alert("Export failed. Please check the console for details.")
    }
  }

  const selectedDocument = documents.find((d) => d.id === selectedDoc)

  if (!mounted) return null

  const onDragStart = (id: string) => {
    setDraggingId(id)
  }

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const onDrop = (targetId: string | "FORCED" | "QUEUE") => {
    if (!draggingId) return

    const draggedTask = tasks.find((t) => t.id === draggingId)
    if (!draggedTask) return

    // Reordering logic
    const newTasks = [...tasks]
    const draggedIdx = newTasks.findIndex((t) => t.id === draggingId)

    if (targetId === "FORCED") {
      // Move to front (will become forced)
      const [removed] = newTasks.splice(draggedIdx, 1)
      removed.createdAt = Math.min(...newTasks.map((t) => t.createdAt)) - 1
      setTasks([removed, ...newTasks])
    } else if (targetId === "QUEUE") {
      // Move to end of queue
      const [removed] = newTasks.splice(draggedIdx, 1)
      removed.createdAt = Date.now()
      setTasks([...newTasks, removed])
    } else {
      // Swap or insert before target
      const targetIdx = newTasks.findIndex((t) => t.id === targetId)
      const [removed] = newTasks.splice(draggedIdx, 1)
      const newTargetIdx = newTasks.findIndex((t) => t.id === targetId)
      newTasks.splice(newTargetIdx, 0, removed)

      // Update timestamps to maintain order
      const updatedTasks = newTasks.map((t, idx) => ({
        ...t,
        createdAt: Date.now() - (newTasks.length - idx) * 1000,
      }))
      setTasks(updatedTasks)
    }

    setDraggingId(null)
  }

  const renderContent = () => {
    if (mode === "DOCS") {
      return (
        <div className="flex h-[calc(100vh-180px)]">
          {/* Document List */}
          <div className="w-80 border-r-4 border-black p-6 overflow-y-auto">
            <div className="mb-4 pb-2 border-b-2 border-black">
              <h2 className="text-xl font-bold uppercase">DOCUMENTS</h2>
            </div>
            <button
              onClick={addDocument}
              className="w-full p-3 border-2 border-black bg-black text-white hover:bg-gray-800 mb-4 uppercase font-bold"
            >
              + NEW DOCUMENT
            </button>
            <div className="space-y-2">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc.id)}
                  className={`w-full text-left p-3 border-2 border-black uppercase font-bold transition-colors ${
                    selectedDoc === doc.id ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
                  }`}
                >
                  {doc.title}
                </button>
              ))}
            </div>
          </div>

          {/* Document Editor */}
          <div className="flex-1 p-6 overflow-y-auto">
            {selectedDocument ? (
              <div className="space-y-4">
                <input
                  type="text"
                  value={selectedDocument.title}
                  onChange={(e) => updateDocument(selectedDocument.id, { title: e.target.value })}
                  className="w-full text-2xl font-bold uppercase border-b-4 border-black pb-2 bg-transparent focus:outline-none"
                />
                <textarea
                  value={selectedDocument.content}
                  onChange={(e) => updateDocument(selectedDocument.id, { content: e.target.value })}
                  className="w-full h-[calc(100vh-320px)] p-4 border-2 border-black focus:outline-none resize-none font-mono"
                  placeholder="START WRITING..."
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="uppercase text-gray-600">NO DOCUMENT SELECTED</p>
              </div>
            )}
          </div>
        </div>
      )
    }

    if (mode === "CAL") {
      const groupedByDate = calendarTasks.reduce(
        (acc, task) => {
          if (!acc[task.date]) acc[task.date] = []
          acc[task.date].push(task)
          return acc
        },
        {} as Record<string, (CalendarTask & { for?: string })[]>,
      )

      const sortedDates = Object.keys(groupedByDate).sort()

      return (
        <div className="p-6 h-[calc(100vh-180px)] overflow-y-auto">
          <div className="mb-4 pb-2 border-b-2 border-black flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold uppercase">CALENDAR</h2>
              <p className="text-xs mt-1 uppercase">DEADLINE AWARENESS</p>
            </div>
            <button
              onClick={() => setShowCalendarPicker(!showCalendarPicker)}
              className="px-4 py-2 border-2 border-black bg-black text-white hover:bg-gray-800 uppercase font-bold"
            >
              {showCalendarPicker ? "- CLOSE FORM" : "+ ADD DATE"}
            </button>
          </div>

          {showCalendarPicker && (
            <div className="mb-10 grid md:grid-cols-2 gap-8 p-6 border-4 border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              {/* Input Side */}
              <div className="space-y-4">
                <h3 className="font-bold uppercase text-xl border-b-2 border-black pb-2 text-black">CREATE TEMPLATE</h3>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-gray-500">RECIPIENT / TARGET</label>
                  <input
                    type="text"
                    value={calendarTaskFor}
                    onChange={(e) => setCalendarTaskFor(e.target.value)}
                    placeholder="FOR WHOM..."
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black focus:bg-yellow-50 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-500">DATE</label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-gray-500">TIME</label>
                    <input
                      type="time"
                      value={calendarTaskTime}
                      onChange={(e) => setCalendarTaskTime(e.target.value)}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-gray-500">TASK ACTION</label>
                  <input
                    type="text"
                    value={calendarTaskText}
                    onChange={(e) => setCalendarTaskText(e.target.value)}
                    placeholder="ACTION TO EXECUTE..."
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-gray-500">TAG / STARTUP</label>
                  <select
                    value={calendarTaskStartup}
                    onChange={(e) => setCalendarTaskStartup(e.target.value)}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black outline-none"
                  >
                    <option value="">NO STARTUP</option>
                    <option value="LUMI">LUMI</option>
                    <option value="VYBE">VYBE</option>
                    <option value="CONV">CONV</option>
                    <option value="SNAP">SNAP</option>
                  </select>
                </div>

                <button
                  onClick={addCalendarTask}
                  disabled={!calendarTaskText || !selectedDate}
                  className="w-full p-4 border-2 border-black bg-black text-white hover:bg-gray-800 uppercase font-bold transition-all active:translate-y-1 disabled:opacity-50"
                >
                  EXECUTE ENTRY
                </button>
              </div>

              {/* Preview Side */}
              <div className="bg-gray-50 border-2 border-dashed border-gray-400 p-6 flex flex-col justify-center items-center text-center">
                <h3 className="text-[10px] font-bold uppercase text-gray-400 mb-6 tracking-widest">
                  LIVE FORMAT PREVIEW
                </h3>

                {calendarTaskText || selectedDate || calendarTaskFor ? (
                  <div className="w-full max-w-xs bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div className="text-left space-y-4">
                      <div className="border-b border-black pb-2">
                        <p className="text-[8px] font-bold text-gray-500 uppercase">SUBJECT</p>
                        <p className="font-bold text-black uppercase truncate">{calendarTaskFor || "---"}</p>
                      </div>

                      <div className="flex justify-between">
                        <div>
                          <p className="text-[8px] font-bold text-gray-500 uppercase">SCHEDULED</p>
                          <p className="text-xs font-bold text-black uppercase">{selectedDate || "---"}</p>
                          <p className="text-[10px] font-bold text-gray-400 uppercase">{calendarTaskTime || "--:--"}</p>
                        </div>
                        {calendarTaskStartup && (
                          <div className="text-right">
                            <p className="text-[8px] font-bold text-gray-500 uppercase">TAG</p>
                            <p className="text-[10px] font-black bg-black text-white px-1 inline-block">
                              {calendarTaskStartup}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="pt-2">
                        <p className="text-[8px] font-bold text-gray-500 uppercase">TASK</p>
                        <p className="text-sm font-bold text-black uppercase leading-tight italic">
                          "{calendarTaskText || "WAITING FOR INPUT..."}"
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-400 uppercase text-xs">DATA REQUIRED FOR PREVIEW</p>
                )}
              </div>
            </div>
          )}

          {sortedDates.length === 0 ? (
            <div className="p-4 border-4 border-black bg-gray-100">
              <p className="text-sm uppercase text-gray-600">NO SCHEDULED TASKS</p>
            </div>
          ) : (
            <div className="space-y-6">
              {sortedDates.map((date) => (
                <div key={date}>
                  <h3 className="text-lg font-bold uppercase mb-2 border-b-2 border-black pb-1">{date}</h3>
                  <div className="space-y-2">
                    {groupedByDate[date].map((task) => (
                      <div
                        key={task.id}
                        className="relative p-4 border-2 border-black bg-white group hover:bg-yellow-50 transition-colors"
                      >
                        <button
                          onClick={(e) => deleteCalendarTask(task.id, e)}
                          className="absolute top-2 right-2 p-1 bg-black text-white hover:bg-red-600 transition-colors z-10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>

                        <div className="grid grid-cols-[1fr_auto] gap-4 items-start pr-8">
                          <div>
                            {task.for && (
                              <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">
                                FOR: <span className="text-black">{task.for}</span>
                              </p>
                            )}
                            <p className="font-black uppercase text-lg text-black leading-none mb-1">{task.text}</p>
                            <div className="flex gap-3 items-center">
                              {task.time && (
                                <p className="text-[10px] uppercase font-bold bg-black text-white px-1">{task.time}</p>
                              )}
                              {task.startup && (
                                <p className="text-[10px] uppercase font-bold text-gray-600 tracking-tighter">
                                  [{task.startup}]
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right opacity-20 group-hover:opacity-100 transition-opacity">
                            <p className="text-[8px] font-bold uppercase text-gray-400">STATUS</p>
                            <p className="text-[10px] font-bold uppercase text-black">PENDING</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    }

    if (mode === "CLIENTS") {
      const activeClients = clients.filter((c) => c.status === "active")
      const formatCurrency = (amount: number, currency = "INR") => {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency,
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(amount)
      }

      // Calculate total revenue and budget with currency consideration (simplified here, assuming single currency for total for simplicity)
      const totalRevenue = clients.reduce((sum, c) => sum + c.amountPaid, 0)
      const totalBudget = clients.reduce((sum, c) => sum + c.budget, 0)

      return (
        <div className="p-6 h-[calc(100vh-180px)] overflow-y-auto bg-gray-50">
          <div className="mb-6 pb-4 border-b-2 border-black">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold uppercase">CLIENT MANAGEMENT</h2>
                <p className="text-xs mt-1 uppercase">TRACK ALL CLIENT PROJECTS</p>
              </div>
              <button
                onClick={() => setShowClientForm(!showClientForm)}
                className="px-4 py-2 border-2 border-black bg-black text-white hover:bg-gray-800 uppercase font-bold"
              >
                + NEW CLIENT
              </button>
            </div>

            {/* Dashboard Stats */}
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="p-4 border-2 border-black bg-white">
                <p className="text-xs uppercase text-gray-600">ACTIVE CLIENTS</p>
                <p className="text-2xl font-bold text-black">{activeClients.length}</p>
              </div>
              <div className="p-4 border-2 border-black bg-white">
                <p className="text-xs uppercase text-gray-600">TOTAL REVENUE</p>
                <p className="text-2xl font-bold text-black">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="p-4 border-2 border-black bg-white">
                <p className="text-xs uppercase text-gray-600">TOTAL BUDGET</p>
                <p className="text-2xl font-bold text-black">{formatCurrency(totalBudget)}</p>
              </div>
            </div>
          </div>

          {showClientForm && (
            <div className="mb-6 p-4 border-4 border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <h3 className="font-bold uppercase mb-4 text-black">NEW CLIENT</h3>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="CLIENT NAME"
                  value={clientForm.name || ""}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  className="p-2 border-2 border-black uppercase font-bold col-span-2 text-black"
                />
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">CURRENCY</label>
                  <select
                    value={clientForm.currency || "INR"}
                    onChange={(e) => setClientForm({ ...clientForm, currency: e.target.value })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">RUPEES (₹)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">ONBOARD DATE</label>
                  <input
                    type="date"
                    value={clientForm.onboardDate || ""}
                    onChange={(e) => setClientForm({ ...clientForm, onboardDate: e.target.value })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">WORK START DATE</label>
                  <input
                    type="date"
                    value={clientForm.workStartDate || ""}
                    onChange={(e) => setClientForm({ ...clientForm, workStartDate: e.target.value })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">WORK END DATE</label>
                  <input
                    type="date"
                    value={clientForm.workEndDate || ""}
                    onChange={(e) => setClientForm({ ...clientForm, workEndDate: e.target.value })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">STATUS</label>
                  <select
                    value={clientForm.status || "active"}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, status: e.target.value as "active" | "completed" | "paused" })
                    }
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  >
                    <option value="active">ACTIVE</option>
                    <option value="paused">PAUSED</option>
                    <option value="completed">COMPLETED</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">BUDGET</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={clientForm.budget || ""}
                    onChange={(e) => setClientForm({ ...clientForm, budget: Number(e.target.value) })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-gray-600 block mb-1">AMOUNT PAID</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={clientForm.amountPaid || ""}
                    onChange={(e) => setClientForm({ ...clientForm, amountPaid: Number(e.target.value) })}
                    className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <input
                  type="text"
                  placeholder="WORK ASSIGNED"
                  value={clientForm.workAssigned || ""}
                  onChange={(e) => setClientForm({ ...clientForm, workAssigned: e.target.value })}
                  className="p-2 border-2 border-black uppercase font-bold text-black"
                />
                <input
                  type="text"
                  placeholder="DOMAIN"
                  value={clientForm.domain || ""}
                  onChange={(e) => setClientForm({ ...clientForm, domain: e.target.value })}
                  className="p-2 border-2 border-black uppercase font-bold text-black"
                />
                <textarea
                  placeholder="NOTES"
                  value={clientForm.notes || ""}
                  onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                  className="p-2 border-2 border-black uppercase font-bold col-span-2 h-24 text-black"
                />
                <div className="col-span-2 mt-2 pt-4 border-t-2 border-black">
                  <h4 className="font-bold uppercase text-black">PAYMENT RECEIPT DETAILS</h4>
                  <p className="text-xs mt-1 uppercase text-gray-600">
                    ENTER THE EXACT DETAILS THAT SHOULD APPEAR ON THE PAYMENT RECEIPT.
                  </p>
                </div>
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">RECEIVED FROM - COMPANY NAME</label>
                    <input
                      type="text"
                      placeholder="COMPANY NAME"
                      value={clientForm.receivedFrom || ""}
                      onChange={(e) => setClientForm({ ...clientForm, receivedFrom: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">RECEIVED BY - COMPANY NAME</label>
                    <input
                      type="text"
                      placeholder="COMPANY NAME"
                      value={clientForm.receivedBy || ""}
                      onChange={(e) => setClientForm({ ...clientForm, receivedBy: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">AMOUNT RECEIVED</label>
                    <input
                      type="text"
                      placeholder="₹___"
                      value={clientForm.receiptAmountReceived || ""}
                      onChange={(e) => setClientForm({ ...clientForm, receiptAmountReceived: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">IN WORDS</label>
                    <input
                      type="text"
                      placeholder="RUPEES _____ ONLY"
                      value={clientForm.amountInWords || ""}
                      onChange={(e) => setClientForm({ ...clientForm, amountInWords: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">MODE OF PAYMENT</label>
                    <select
                      value={clientForm.paymentMode || "bank-transfer"}
                      onChange={(e) => setClientForm({ ...clientForm, paymentMode: e.target.value as Client["paymentMode"] })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    >
                      <option value="cash">CASH</option>
                      <option value="bank-transfer">BANK TRANSFER</option>
                      <option value="upi">UPI</option>
                      <option value="cheque">CHEQUE</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">CHEQUE NO. (IF APPLICABLE)</label>
                    <input
                      type="text"
                      placeholder="CHEQUE NUMBER"
                      value={clientForm.chequeNumber || ""}
                      onChange={(e) => setClientForm({ ...clientForm, chequeNumber: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">FOR</label>
                    <input
                      type="text"
                      placeholder="SERVICE DESCRIPTION / INVOICE #"
                      value={clientForm.paymentFor || ""}
                      onChange={(e) => setClientForm({ ...clientForm, paymentFor: e.target.value })}
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase text-gray-600 block mb-1">BALANCE DUE</label>
                    <input
                      type="text"
                      value={
                        Math.max(0, (clientForm.budget || 0) - (clientForm.amountPaid || 0)) === 0
                          ? "NIL"
                          : `₹${Math.max(0, (clientForm.budget || 0) - (clientForm.amountPaid || 0)).toLocaleString("en-IN")}`
                      }
                      readOnly
                      className="w-full p-2 border-2 border-black uppercase font-bold text-black bg-gray-100"
                    />
                  </div>
                </div>
                <p className="col-span-2 text-xs font-bold uppercase text-black">
                  I HEREBY ACKNOWLEDGE RECEIPT OF THE ABOVE PAYMENT.
                </p>
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="SIGNATURE OF RECEIVER"
                    value={clientForm.receiverSignature || ""}
                    onChange={(e) => setClientForm({ ...clientForm, receiverSignature: e.target.value })}
                    className="p-2 border-2 border-black uppercase font-bold text-black"
                  />
                  <input
                    type="text"
                    placeholder="RECEIVER NAME"
                    value={clientForm.receiverName || ""}
                    onChange={(e) => setClientForm({ ...clientForm, receiverName: e.target.value })}
                    className="p-2 border-2 border-black uppercase font-bold text-black"
                  />
                  <input
                    type="text"
                    placeholder="SIGNATURE OF CLIENT"
                    value={clientForm.clientSignature || ""}
                    onChange={(e) => setClientForm({ ...clientForm, clientSignature: e.target.value })}
                    className="p-2 border-2 border-black uppercase font-bold text-black"
                  />
                  <input
                    type="text"
                    placeholder="CLIENT NAME"
                    value={clientForm.receiptClientName || ""}
                    onChange={(e) => setClientForm({ ...clientForm, receiptClientName: e.target.value })}
                    className="p-2 border-2 border-black uppercase font-bold text-black"
                  />
                </div>
                <div className="col-span-2 flex gap-2">
                  <button
                    onClick={addClient}
                    className="flex-1 p-2 border-2 border-black bg-black text-white hover:bg-gray-800 uppercase font-bold"
                  >
                    ADD CLIENT
                  </button>
                  <button
                    onClick={() => setShowClientForm(false)}
                    className="px-4 p-2 border-2 border-black bg-white text-black hover:bg-gray-100 uppercase font-bold"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Client List */}
          <div className="space-y-8 max-w-2xl mx-auto pb-12">
            {clients.length === 0 ? (
              <div className="p-4 border-4 border-black bg-white">
                <p className="text-sm uppercase text-gray-600">NO CLIENTS YET</p>
              </div>
            ) : (
              clients.map((client) => (
                <div
                  key={client.id}
                  id={`client-card-${client.id}`}
                  className="p-6 border-4 border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden"
                >
                  {/* Status Badge - Now Editable */}
                  <div className="absolute top-0 right-0 p-2 flex items-center gap-2">
                    <select
                      value={client.status}
                      onChange={(e) => updateClientStatus(client.id, e.target.value as Client["status"])}
                      className={`text-[10px] font-bold uppercase px-2 py-1 border-2 border-black focus:outline-none ${
                        client.status === "active"
                          ? "bg-green-400 text-black"
                          : client.status === "completed"
                            ? "bg-blue-400 text-black"
                            : "bg-yellow-400 text-black"
                      }`}
                    >
                      <option value="active">ACTIVE</option>
                      <option value="completed">COMPLETED</option>
                      <option value="paused">PAUSED</option>
                    </select>
                  </div>

                  <div className="mb-8">
                    <h3 className="text-3xl font-black uppercase text-black leading-none mb-1">{client.name}</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-8">
                    <div className="border-l-4 border-black pl-4">
                      <p className="text-[10px] font-black uppercase text-gray-400 mb-1">TIMELINE</p>
                      <p className="text-sm font-bold text-black">START: {client.workStartDate}</p>
                      <p className="text-sm font-bold text-black">END: {client.workEndDate || "ONGOING"}</p>
                    </div>
                    <div className="border-l-4 border-black pl-4">
                      <p className="text-[10px] font-black uppercase text-gray-400 mb-1">FINANCIALS</p>
                      <p className="text-sm font-bold text-black">
                        BUDGET: {client.currency} {client.budget.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-black">
                        PAID: {client.currency} {client.amountPaid.toLocaleString()}
                      </p>
                      <p className="text-sm font-bold text-black">
                        MODE: {(client.paymentMode || "bank-transfer").replace("-", " ").toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <p className="text-[10px] font-black uppercase text-gray-400 mb-2">ENGAGEMENT STATUS</p>
                    <div className="h-4 border-2 border-black bg-gray-100 relative">
                      <div
                        className="h-full bg-black"
                        style={{ width: `${Math.min(100, (client.amountPaid / (client.budget || 1)) * 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between mt-1">
                      <p className="text-[9px] font-bold text-black uppercase">PAYMENT PROGRESS</p>
                      <div className="text-right">
                        <p className="text-[9px] font-bold text-black">
                          {Math.round((client.amountPaid / (client.budget || 1)) * 100)}%
                        </p>
                        <p className="mt-2 text-[10px] font-black text-black uppercase">LUPUS AI LABS PVT. LIMITED</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => exportClientCard(client.id)}
                      className="flex-1 py-2 border-2 border-black bg-black text-white hover:bg-gray-800 uppercase font-bold text-xs flex items-center justify-center gap-2 transition-transform active:scale-95"
                    >
                      <Download size={14} /> DOWNLOAD REPORT
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("ARCHIVE CLIENT DATA?")) {
                          setClients(clients.filter((c) => c.id !== client.id))
                        }
                      }}
                      className="p-2 border-2 border-black bg-white text-black hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )
    }

    // Default: Execution mode (same for EXEC and startup modes)
    return (
      <div className="grid md:grid-cols-2 h-full overflow-hidden">
        {/* Left Column - FORCED TASK */}
        <div
          className="border-r-4 border-black p-6 overflow-y-auto"
          onDragOver={onDragOver}
          onDrop={() => onDrop("FORCED")}
        >
          <div className="mb-4 pb-2 border-b-2 border-black flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold uppercase">FORCED</h2>
              <p className="text-xs mt-1 uppercase">COMPLETE THIS FIRST</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportTasks}
                className="p-2 border-2 border-black bg-white text-black hover:bg-gray-100"
                title="EXPORT TASKS"
              >
                <Download className="w-4 h-4" />
              </button>
              {completedTasks.length > 0 && (
                <button
                  onClick={deleteAllCompleted}
                  className="p-2 border-2 border-black bg-red-600 text-white hover:bg-red-700"
                  title="DELETE ALL COMPLETED"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {forcedTask ? (
            <div className="relative" draggable onDragStart={() => onDragStart(forcedTask.id)}>
              <button
                onClick={() => toggleTask(forcedTask.id)}
                className="w-full text-left p-4 border-4 border-black bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 border-2 border-white flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="text-lg font-bold uppercase break-words">{forcedTask.text}</span>
                    {forcedTask.startup && <p className="text-xs uppercase mt-1 opacity-80">{forcedTask.startup}</p>}
                  </div>
                </div>
              </button>
              <button
                onClick={(e) => deleteTask(forcedTask.id, e)}
                className="absolute top-2 right-2 p-1 bg-black text-white hover:bg-gray-800"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="p-4 border-4 border-black bg-gray-100">
              <p className="text-sm uppercase text-gray-600">NO FORCED TASKS</p>
            </div>
          )}
        </div>

        {/* Right Column - OTHER TASKS */}
        <div className="flex flex-col h-full overflow-hidden" onDragOver={onDragOver} onDrop={() => onDrop("QUEUE")}>
          <div className="p-6 pb-0">
            <div className="mb-4 pb-2 border-b-2 border-black">
              <h2 className="text-xl font-bold uppercase">QUEUE</h2>
              <p className="text-xs mt-1 uppercase">{otherTasks.length} TASKS WAITING</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 pt-0 space-y-8">
            <div className="space-y-3">
              {otherTasks.map((task) => (
                <div
                  key={task.id}
                  className="relative"
                  draggable
                  onDragStart={() => onDragStart(task.id)}
                  onDragOver={onDragOver}
                  onDrop={(e) => {
                    e.stopPropagation()
                    onDrop(task.id)
                  }}
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="w-full text-left p-3 border-2 border-black bg-white text-black hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 border-2 border-black flex-shrink-0 mt-0.5" />
                      <div className="flex-1 pr-8">
                        <span className="font-bold uppercase break-words">{task.text}</span>
                        {task.startup && <p className="text-xs uppercase mt-1 text-gray-600">{task.startup}</p>}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={(e) => deleteTask(task.id, e)}
                    className="absolute top-2 right-2 p-1 bg-black text-white hover:bg-gray-800"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <div className="pb-6">
                <div className="mb-4 pb-2 border-b-2 border-black">
                  <h2 className="text-xl font-bold uppercase">COMPLETED</h2>
                  <p className="text-xs mt-1 uppercase">{completedTasks.length} TASKS DONE</p>
                </div>

                <div className="space-y-3">
                  {completedTasks.map((task) => (
                    <div key={task.id} className="relative">
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="w-full text-left p-3 border-2 border-black bg-green-600 text-white hover:bg-green-700 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 border-2 border-white bg-white flex-shrink-0 mt-0.5" />
                          <div className="flex-1 pr-8">
                            <span className="font-bold uppercase break-words line-through">{task.text}</span>
                            {task.startup && <p className="text-xs uppercase mt-1 opacity-80">{task.startup}</p>}
                          </div>
                        </div>
                      </button>
                      <button
                        onClick={(e) => deleteTask(task.id, e)}
                        className="absolute top-2 right-2 p-1 bg-black text-white hover:bg-gray-800"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-black text-white font-mono flex overflow-hidden">
      <div className="w-16 border-r-4 border-white flex flex-col items-center py-6 gap-4">
        {(["EXEC", "LUMI", "VYBE", "CONV", "SNAP", "DOCS", "CAL", "CLIENTS"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`w-full py-2 text-center font-bold uppercase text-xs transition-all border-2 ${
              mode === m ? "bg-white text-black border-white" : "text-white border-transparent hover:border-white"
            }`}
          >
            {m === "CLIENTS" ? "CLI" : m}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b-4 border-white p-6 flex-shrink-0">
          <h1 className="text-4xl font-bold uppercase tracking-tight">DEEMANE EXECUTION OS</h1>
          <p className="mt-2 text-sm uppercase">
            {mode === "EXEC" && "FORCED EXECUTION PROTOCOL"}
            {mode === "LUMI" && "LUMI STARTUP MODE"}
            {mode === "VYBE" && "VYBE STARTUP MODE"}
            {mode === "CONV" && "CONV STARTUP MODE"}
            {mode === "SNAP" && "SNAP STARTUP MODE"}
            {mode === "DOCS" && "DOCUMENT SYSTEM"}
            {mode === "CAL" && "CALENDAR VIEW"}
            {mode === "CLIENTS" && "CLIENT MANAGEMENT SYSTEM"}
          </p>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">{renderContent()}</div>

        {/* Bottom Input - Only show for execution modes */}
        {mode !== "DOCS" && mode !== "CAL" && mode !== "CLIENTS" && (
          <div className="border-t-4 border-white bg-black flex-shrink-0">
            <form onSubmit={addTask} className="flex gap-0">
              <select
                value={selectedStartup || ""}
                onChange={(e) =>
                  setSelectedStartup(e.target.value ? (e.target.value as "LUMI" | "VYBE" | "CONV" | "SNAP") : undefined)
                }
                className="px-4 bg-black text-white border-r-4 border-white uppercase font-bold focus:outline-none"
              >
                <option value="">ALL</option>
                <option value="LUMI">LUMI</option>
                <option value="VYBE">VYBE</option>
                <option value="CONV">CONV</option>
                <option value="SNAP">SNAP</option>
              </select>
              <input
                id="task-input"
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="ADD NEW TASK..."
                className="flex-1 p-4 text-lg font-bold uppercase border-0 focus:outline-none focus:ring-0 bg-black text-white placeholder-gray-600"
              />
              <button
                type="submit"
                className="px-8 bg-white text-black hover:bg-gray-200 transition-colors border-l-4 border-white"
              >
                <Plus className="w-6 h-6" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
