import {deflateRawSync,inflateRawSync} from 'node:zlib'
const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50
const UTF8_FLAG = 0x0800

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buffer) {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

export function writeZip(entries) {
  const localParts = []
  const centralParts = []
  let offset = 0
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data)
    const compressed = deflateRawSync(data, { level: 1 })
    const checksum = crc32(data)
    const flags = entry.utf8 ? UTF8_FLAG : 0
    const local = Buffer.alloc(30)
    local.writeUInt32LE(LOCAL_SIGNATURE, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(flags, 6)
    local.writeUInt16LE(8, 8)
    local.writeUInt16LE(entry.dosTime, 10)
    local.writeUInt16LE(entry.dosDate, 12)
    local.writeUInt32LE(checksum, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    localParts.push(local, name, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(CENTRAL_SIGNATURE, 0)
    central.writeUInt16LE(entry.versionMadeBy || 20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(flags, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(entry.dosTime, 12)
    central.writeUInt16LE(entry.dosDate, 14)
    central.writeUInt32LE(checksum, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(entry.internalAttributes || 0, 36)
    central.writeUInt32LE(entry.externalAttributes || 0, 38)
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, name)
    offset += local.length + name.length + compressed.length
  }
  const central = Buffer.concat(centralParts)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(EOCD_SIGNATURE, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(central.length, 12)
  end.writeUInt32LE(offset, 16)
  end.writeUInt16LE(0, 20)
  return Buffer.concat([...localParts, central, end])
}
export function readZip(buffer,limit=Infinity) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new Error('工作簿文件为空或已损坏。')
  }
  let eocd = -1
  const lower = Math.max(0, buffer.length - 0xffff - 22)
  for (let i = buffer.length - 22; i >= lower; i -= 1) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('工作簿不是有效的 XLSX 压缩包。')
  const totalEntries = buffer.readUInt16LE(eocd + 10)
  const centralSize = buffer.readUInt32LE(eocd + 12)
  const centralOffset = buffer.readUInt32LE(eocd + 16)
  if (totalEntries === 0xffff || centralOffset === 0xffffffff || centralSize === 0xffffffff) {
    throw new Error('暂不支持 ZIP64 格式的工作簿。')
  }
  if (centralOffset + centralSize > buffer.length) {
    throw new Error('工作簿的目录信息不完整。')
  }
  const entries = []
  let cursor = centralOffset
  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== CENTRAL_SIGNATURE) {
      throw new Error('工作簿的目录条目已损坏。')
    }
    const versionMadeBy = buffer.readUInt16LE(cursor + 4)
    const flags = buffer.readUInt16LE(cursor + 8)
    const method = buffer.readUInt16LE(cursor + 10)
    const dosTime = buffer.readUInt16LE(cursor + 12)
    const dosDate = buffer.readUInt16LE(cursor + 14)
    const expectedCrc = buffer.readUInt32LE(cursor + 16)
    const compressedSize = buffer.readUInt32LE(cursor + 20)
    const uncompressedSize = buffer.readUInt32LE(cursor + 24)
    const nameLength = buffer.readUInt16LE(cursor + 28)
    const extraLength = buffer.readUInt16LE(cursor + 30)
    const commentLength = buffer.readUInt16LE(cursor + 32)
    const internalAttributes = buffer.readUInt16LE(cursor + 36)
    const externalAttributes = buffer.readUInt32LE(cursor + 38)
    const localOffset = buffer.readUInt32LE(cursor + 42)
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error('暂不支持 ZIP64 格式的工作簿。')
    }
    if ((flags & 0x1) !== 0) throw new Error('不能修改已加密的工作簿。')
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8')
    const next = cursor + 46 + nameLength + extraLength + commentLength
    if (next > buffer.length) throw new Error('工作簿的目录条目已损坏。')
    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      throw new Error(`工作簿条目 ${name} 的本地头无效。`)
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26)
    const localExtraLength = buffer.readUInt16LE(localOffset + 28)
    const dataStart = localOffset + 30 + localNameLength + localExtraLength
    if (dataStart + compressedSize > buffer.length) {
      throw new Error(`工作簿条目 ${name} 的数据不完整。`)
    }
    if(uncompressedSize>limit)throw new Error('文档解压后过大')
    limit-=uncompressedSize
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize)
    let data
    try {
      if (method === 0) data = Buffer.from(compressed)
      else if (method === 8) data = inflateRawSync(compressed,{maxOutputLength:Math.max(1,uncompressedSize)})
      else throw new Error(`unsupported zip method ${method}`)
    } catch (error) {
      throw new Error(`无法解压工作簿条目 ${name}。`, { cause: error })
    }
    if(data.length!==uncompressedSize)throw Error("文档长度不匹配")
    if (crc32(data) !== expectedCrc) {
      throw new Error(`工作簿条目 ${name} 的校验和不匹配。`)
    }
    entries.push({
      name, data, versionMadeBy, dosTime, dosDate, internalAttributes, externalAttributes,
      utf8: (flags & UTF8_FLAG) !== 0,
    })
    cursor = next
  }
  return entries
}

