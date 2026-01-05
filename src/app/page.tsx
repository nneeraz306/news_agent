import fundingData from "@/data/funding.json";
// If the file doesn't exist yet, typescript might complain. 
// You can create a dummy funding.json with [] inside it to start.

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto p-8 font-sans">
      <h1 className="text-4xl font-extrabold mb-8 tracking-tight">
        🦄 Niche Funding Hunt
      </h1>
      
      <div className="space-y-6">
        {/* If array is empty, show message */}
        {fundingData.length === 0 && (
          <p className="text-gray-500">No new funding found this week.</p>
        )}

        {fundingData.map((item: any, i: number) => (
          <div key={i} className="border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition">
            <div className="flex justify-between items-start">
              <h2 className="text-xl font-bold text-gray-900">{item.title}</h2>
              <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded">
                {item.amount}
              </span>
            </div>
            <p className="mt-2 text-gray-600">{item.summary}</p>
            <div className="mt-4 flex justify-between items-center text-sm text-gray-500">
              <span>{item.date}</span>
              <a 
                href={item.source} 
                target="_blank" 
                className="text-blue-600 hover:underline font-medium"
              >
                View Source →
              </a>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}