# https://github.com/inu-zip/atcoder-julia-lib/blob/main/atjlbase.jl
const INPUT = split(read(stdin, String))
const POS = Ref(1)

const OUT = IOBuffer()

#=
# 競技プログラミング補助ライブラリ 説明書

## 概要
AtCoder向けのJuliaテンプレートです。入力読み取り、高速出力、1次元DPの補助関数を含みます。

## 入力関数
- readstr()          : 次のトークンを String で返す
- readint()          : 次のトークンを Int で返す
- readvec(n)         : n個の整数を Vector{Int} で返す(1始まり)
- readgrid(h)        : h行の文字列を Vector{String} で返す
- readintgrid(h, w)  : h x w の整数行列を返す
- readvecs(h, w)     : h行w列を読み、列ごとの Vector{Int} を w 本返す(A, B = readvecs(h, 2))

## 出力関数
- output(x...)       : 内部バッファに溜める(引数は空白区切り、末尾に改行)
                       例: output(1, 2) → "1 2" + 改行
  solve() の後で write(stdout, take!(OUT)) と flush(stdout) により一括出力する。

## 1次元DP補助
- INF            : typemax(Int) ÷ 2。INF + 重み の加算でもオーバーフローしない。
- makedp1(v, n)  : 長さ n の配列を値 v で初期化する。
                   添字は 0 始まり(0..n-1)。内部で 1 だけずらしているので、
                   dp[0] が先頭要素になる。
                   例: dp = makedp1(INF, n + 1) → dp[0]..dp[n] が使える。
- chmin!(a, i, v): a[i] を min(a[i], v) に更新。更新したら true を返す。
- chmax!(a, i, v): a[i] を max(a[i], v) に更新。更新したら true を返す。

## 使用例(cost は readvec で読んだ 1 始まりの配列)
    dp = makedp1(INF, n + 1)
    dp[0] = 0
    for i in 0:n-1
        chmin!(dp, i + 1, dp[i] + cost[i + 1])
    end
    output(dp[n])

## 注意
- makedp1 の配列だけが 0 始まりで、readvec などが返す配列は通常の 1 始まり。
- INF に加算した値は INF 以上になりうるので、到達不能の判定は dp[i] >= INF で行う。
- 経路復元が必要な場合は、更新時(chmin! が true のとき)に遷移元を別配列へ記録する。
=#

function readstr()::String
    s = String(INPUT[POS[]])
    POS[] += 1
    return s
end

function readint()::Int
    return parse(Int, readstr())
end

function readvec(n::Integer)::Vector{Int}
    return [readint() for _ in 1:n]
end

function readgrid(h::Integer)::Vector{String}
    return [readstr() for _ in 1:h]
end

function readintgrid(h::Integer, w::Integer)::Matrix{Int}
    g = Matrix{Int}(undef, h, w)
    for i in 1:h, j in 1:w
        g[i, j] = readint()
    end
    return g
end

# h行w列を読み、列ごとの配列(w本、各長さh)を返す
function readvecs(h::Integer, w::Integer)::Vector{Vector{Int}}
    cols = [Vector{Int}(undef, h) for _ in 1:w]
    for i in 1:h, j in 1:w
        cols[j][i] = readint()
    end
    return cols
end

# 高速出力: 内部のバッファに溜めて、最後にまとめて書き出す(引数は空白区切り)
function output(x...)
    println(OUT, join(x, ' '))
end

# DP補助
const INF = typemax(Int) ÷ 2

# 0始まりの1次元配列(外部パッケージ不要)
struct Dp0{T} <: AbstractVector{T}
    data::Vector{T}
end

Base.size(a::Dp0) = size(a.data)
Base.axes(a::Dp0) = (Base.IdentityUnitRange(0:length(a.data)-1),)
Base.@propagate_inbounds Base.getindex(a::Dp0, i::Int) = a.data[i + 1]
Base.@propagate_inbounds Base.setindex!(a::Dp0, v, i::Int) = (a.data[i + 1] = v)

# 長さnの0始まり配列(添字 0..n-1)を値vで初期化する
function makedp1(v::T, n::Integer) where {T}
    return Dp0{T}(fill(v, n))
end

# a[i] を min(a[i], v) に更新する。更新されたら true
function chmin!(a::AbstractVector, i::Integer, v)::Bool
    if v < a[i]
        a[i] = v
        return true
    end
    return false
end

# a[i] を max(a[i], v) に更新する。更新されたら true
function chmax!(a::AbstractVector, i::Integer, v)::Bool
    if v > a[i]
        a[i] = v
        return true
    end
    return false
end

function solve()
    x = 0

    output(x)
end

solve()
write(stdout, take!(OUT))
flush(stdout)
# end loop
